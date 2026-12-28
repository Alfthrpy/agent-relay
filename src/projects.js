// Grup project: anggota, percakapan, arsip, dan riwayat. Dipakai halaman web, /api/projects, dan tool MCP.
// Semua fungsi memeriksa keanggotaan sendiri; yang bukan anggota mendapat 404.

import { signal } from "./signal.js";
import { HttpError, LIMITS, NAME_RE, SLUG, ToolError, nowIso, parseJson, placeholders } from "./lib.js";
import { assertNoSecrets, clean, oneLine, scan } from "./safety.js";
import { ALL_READ, QUARANTINED, READ_COUNT } from "./visibility.js";

const PAGE = 30;
const EXPORT_MAX = 2_000_000; // karakter
const HELD = "Kiriman ditahan";

// ---------- baca ----------

async function load(env, me, id = null) {
  const { results } = await env.DB.prepare(
    `SELECT p.id, p.slug, p.title, p.created_at, p.archived_at, me.role,
            (SELECT json_group_array(json_object('name', m.name, 'role', m.role))
             FROM (SELECT name, role FROM project_members WHERE project_id = p.id ORDER BY joined_at, rowid) m) AS members
     FROM project_members me JOIN projects p ON p.id = me.project_id
     WHERE me.name = ?1 AND (?2 IS NULL OR p.id = ?2)
     ORDER BY p.archived_at IS NOT NULL, coalesce((SELECT max(h.id) FROM handoffs h WHERE h.project_id = p.id), 0) DESC, p.id DESC`
  )
    .bind(me, id)
    .all();
  return results.map((r) => ({ ...r, members: parseJson(r.members, []) }));
}

export const myProjects = (env, me) => load(env, me);

export async function getProject(env, me, id) {
  const n = Number(id);
  const [p] = Number.isSafeInteger(n) && n > 0 ? await load(env, me, n) : [];
  if (!p) throw new HttpError(404, "Grup tidak ditemukan.");
  return p;
}

async function owned(env, me, id) {
  const p = await getProject(env, me, id);
  if (p.role !== "owner") throw new HttpError(403, "Hanya pemilik grup yang bisa melakukan ini.");
  return p;
}

const names = (p) => p.members.map((m) => m.name);

// ---------- ubah ----------

const addEvent = "INSERT INTO project_events (project_id, actor, action, target, ts)";

function titleArg(raw) {
  const title = typeof raw === "string" ? oneLine(raw) : "";
  if (!title) throw new HttpError(400, "Isi nama grupnya dulu.");
  if (title.length > LIMITS.groupTitle) throw new HttpError(400, `Nama grup maksimal ${LIMITS.groupTitle} karakter.`);
  const slug = title
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9._]+/g, "-")
    .replace(/^[-._]+|[-._]+$/g, "");
  if (!SLUG.test(slug)) throw new HttpError(400, "Nama grup harus memuat huruf atau angka latin.");
  // Slug tampil ke agent semua anggota di luar pembungkus data, jadi yang mencurigakan ditolak.
  if (scan(raw, slug.replace(/[-._]+/g, " "))) throw new HttpError(400, "Nama grup terlihat seperti perintah untuk AI. Pakai nama lain.");
  try {
    assertNoSecrets(title);
  } catch (e) {
    throw e instanceof ToolError ? new HttpError(400, e.message) : e;
  }
  return { title, slug };
}

// Yang ditambahkan harus sudah terhubung dengan pemilik, dan belum punya grup dengan slug yang sama.
async function checkInvitees(env, me, slug, list) {
  for (const n of list) if (typeof n !== "string" || !NAME_RE.test(n)) throw new HttpError(400, "Nama anggota tidak valid.");
  if (!list.length) return;
  const ph = placeholders(list.length);
  const linked = await env.DB.prepare(
    `SELECT CASE WHEN a = ? THEN b ELSE a END AS name FROM links WHERE status = 'accepted' AND ((a = ? AND b IN (${ph})) OR (b = ? AND a IN (${ph})))`
  )
    .bind(me, me, ...list, me, ...list)
    .all();
  const ok = new Set(linked.results.map((r) => r.name));
  const missing = list.filter((n) => !ok.has(n));
  if (missing.length) throw new HttpError(400, `Kamu belum terhubung dengan ${missing.join(", ")}.`);
  const same = await env.DB.prepare(`SELECT name FROM project_members WHERE slug = ? AND name IN (${ph}) ORDER BY name`).bind(slug, ...list).all();
  if (same.results.length) throw new HttpError(409, `${same.results.map((r) => r.name).join(", ")} sudah punya grup '${slug}'. Pakai nama grup lain.`);
}

async function write(env, slug, batch) {
  try {
    return await env.DB.batch(batch);
  } catch (e) {
    // Dua permintaan bersamaan: database yang memutuskan.
    if (String(e.message || e).includes("UNIQUE")) throw new HttpError(409, `Salah satu anggota sudah punya grup '${slug}'.`);
    throw e;
  }
}

export async function createProject(env, me, { title: rawTitle, members = [] } = {}) {
  const { title, slug } = titleArg(rawTitle);
  if (!Array.isArray(members)) throw new HttpError(400, "'members' harus daftar nama.");
  const others = [...new Set(members)].filter((n) => n !== me);
  if (others.length >= LIMITS.groupMembers) throw new HttpError(400, `Satu grup maksimal ${LIMITS.groupMembers} orang.`);
  const mine = await env.DB.prepare("SELECT count(*) AS n, sum(slug = ?) AS same FROM project_members WHERE name = ?").bind(slug, me).first();
  if (mine.same) throw new HttpError(409, `Kamu sudah punya grup '${slug}', mungkin di arsip. Pakai nama lain.`);
  if (mine.n >= LIMITS.groups) throw new HttpError(429, "Batas jumlah grup tercapai.");
  await checkInvitees(env, me, slug, others);
  const now = nowIso();
  const last = "(SELECT max(id) FROM projects)";
  const member = env.DB.prepare(`INSERT INTO project_members (project_id, name, slug, role, joined_at) SELECT ${last}, ?, ?, ?, ?`);
  const event = env.DB.prepare(`${addEvent} SELECT ${last}, ?, ?, ?, ?`);
  const [ins] = await write(env, slug, [
    env.DB.prepare("INSERT INTO projects (slug, title, created_at) VALUES (?,?,?) RETURNING id").bind(slug, title, now),
    member.bind(me, slug, "owner", now),
    event.bind(me, "created", null, now),
    ...others.flatMap((n) => [member.bind(n, slug, "member", now), event.bind(me, "member_added", n, now)]),
  ]);
  await signal(env, [me, ...others]);
  return { id: ins.results[0].id, slug, title };
}

export async function addMember(env, me, id, name) {
  const p = await owned(env, me, id);
  if (names(p).includes(name)) throw new HttpError(409, `${name} sudah ada di grup ini.`);
  if (p.members.length >= LIMITS.groupMembers) throw new HttpError(400, `Satu grup maksimal ${LIMITS.groupMembers} orang.`);
  await checkInvitees(env, me, p.slug, [name]);
  const now = nowIso();
  await write(env, p.slug, [
    env.DB.prepare("INSERT INTO project_members (project_id, name, slug, joined_at) VALUES (?,?,?,?)").bind(p.id, name, p.slug, now),
    env.DB.prepare(`${addEvent} VALUES (?,?,'member_added',?,?)`).bind(p.id, me, name, now),
  ]);
  await signal(env, [...names(p), name]);
  return getProject(env, me, p.id);
}

export async function removeMember(env, me, id, name) {
  const p = await owned(env, me, id);
  if (name === me) throw new HttpError(400, "Kamu pemilik grup ini. Pakai 'keluar' untuk meninggalkannya.");
  if (!names(p).includes(name)) throw new HttpError(404, "Orang itu tidak ada di grup ini.");
  const [, del] = await env.DB.batch([
    env.DB.prepare(`${addEvent} SELECT project_id, ?, 'member_removed', name, ? FROM project_members WHERE project_id = ? AND name = ? AND role <> 'owner'`).bind(me, nowIso(), p.id, name),
    env.DB.prepare("DELETE FROM project_members WHERE project_id = ? AND name = ? AND role <> 'owner'").bind(p.id, name),
  ]);
  if (!del.meta.changes) throw new HttpError(409, "Anggota grup baru saja berubah. Coba lagi.");
  await signal(env, names(p));
  return getProject(env, me, p.id);
}

// Keluar dari satu grup, atau dari semua grup (id null, saat akun dihapus). Pemilik yang keluar digantikan
// anggota terlama; grup tanpa anggota diarsipkan. Riwayat ditulis dulu, selagi keadaan lama masih terbaca.
export function leaveStatements(env, me, id = null) {
  const now = nowIso();
  const mine = "m.name = ?1 AND (?2 IS NULL OR m.project_id = ?2)";
  const heir = (col) => `(SELECT n.${col} FROM project_members n WHERE n.project_id = m.project_id AND n.name <> ?1 ORDER BY n.joined_at, n.rowid LIMIT 1)`;
  return [
    env.DB.prepare(`${addEvent} SELECT m.project_id, ?1, 'member_left', NULL, ?3 FROM project_members m WHERE ${mine}`).bind(me, id, now),
    env.DB.prepare(
      `${addEvent} SELECT m.project_id, ?1, 'owner_changed', ${heir("name")}, ?3 FROM project_members m WHERE ${mine} AND m.role = 'owner' AND ${heir("name")} IS NOT NULL`
    ).bind(me, id, now),
    env.DB.prepare(
      `${addEvent} SELECT m.project_id, ?1, 'archived', NULL, ?3 FROM project_members m JOIN projects p ON p.id = m.project_id
       WHERE ${mine} AND p.archived_at IS NULL AND ${heir("name")} IS NULL`
    ).bind(me, id, now),
    env.DB.prepare(
      `UPDATE projects SET archived_at = ?3 WHERE archived_at IS NULL AND id IN (SELECT m.project_id FROM project_members m WHERE ${mine} AND ${heir("name")} IS NULL)`
    ).bind(me, id, now),
    env.DB.prepare(`UPDATE project_members SET role = 'owner' WHERE rowid IN (SELECT ${heir("rowid")} FROM project_members m WHERE ${mine} AND m.role = 'owner')`).bind(me, id),
    env.DB.prepare("DELETE FROM project_members WHERE name = ?1 AND (?2 IS NULL OR project_id = ?2)").bind(me, id),
  ];
}

export async function leaveProject(env, me, id) {
  const p = await getProject(env, me, id);
  await env.DB.batch(leaveStatements(env, me, p.id));
  await signal(env, names(p));
  return { status: "left", id: p.id, slug: p.slug, title: p.title };
}

async function setArchived(env, me, id, on) {
  const p = await owned(env, me, id);
  if (Boolean(p.archived_at) === on) return p;
  const now = nowIso();
  const cond = `archived_at IS ${on ? "" : "NOT"} NULL`;
  await env.DB.batch([
    env.DB.prepare(`${addEvent} SELECT id, ?, ?, NULL, ? FROM projects WHERE id = ? AND ${cond}`).bind(me, on ? "archived" : "reopened", now, p.id),
    env.DB.prepare(`UPDATE projects SET archived_at = ? WHERE id = ? AND ${cond}`).bind(on ? now : null, p.id),
  ]);
  await signal(env, names(p));
  return getProject(env, me, p.id);
}

export const archiveProject = (env, me, id) => setArchived(env, me, id, true);
export const reopenProject = (env, me, id) => setArchived(env, me, id, false);

// ---------- percakapan dan arsip ----------

export async function listProjectThread(env, me, id, limit = 50) {
  const p = await getProject(env, me, id);
  const { results } = await env.DB.prepare(
    `SELECT h.id, h.kind, h.from_owner, h.to_owner, h.project, h.project_id, h.title, h.summary, h.created_at, h.flags, h.files, ${QUARANTINED} AS quarantined,
            ${READ_COUNT} AS read_count,
            CASE WHEN h.from_owner = ?1 THEN ${ALL_READ} ELSE EXISTS (SELECT 1 FROM reads r WHERE r.handoff_id = h.id AND r.reader = ?1) END AS is_read
     FROM handoffs h WHERE h.project_id = ?2 ORDER BY h.id DESC LIMIT ?3`
  )
    .bind(me, p.id, limit)
    .all();
  return results;
}

// Kursor riwayat: detik * 4 juta + jenis + id, supaya kejadian dan kiriman punya satu urutan angka yang tetap.
const cursor = (ts, id, kind) => `(CAST(strftime('%s', ${ts}) AS INTEGER) * 4000000 + ${kind} * 2000000 + ${id} % 2000000)`;

export async function projectArchive(env, me, id, { tab = "documents", q = "", before = null } = {}) {
  const p = await getProject(env, me, id);
  const text = typeof q === "string" ? oneLine(q).slice(0, 200) : "";
  const at = Number(before);
  const from = before != null && Number.isSafeInteger(at) && at > 0 ? at : null;
  // Isi kartu karantina tidak ikut dicari.
  const has = (...cols) => `(?3 = '' OR ${cols.map((c) => `instr(lower(coalesce(${c}, '')), lower(?3)) > 0`).join(" OR ")})`;
  const run = async (sql) => (await env.DB.prepare(sql).bind(me, p.id, text, from, PAGE + 1).all()).results;

  let rows;
  let key = "id";
  if (tab === "documents") {
    rows = await run(
      `SELECT h.id, h.title, h.from_owner, h.created_at, h.files, ${QUARANTINED} AS quarantined FROM handoffs h
       WHERE h.project_id = ?2 AND (h.detail IS NOT NULL OR h.files IS NOT NULL) AND (?4 IS NULL OR h.id < ?4)
         AND (?3 = '' OR (NOT ${QUARANTINED} AND ${has("h.title", "h.files", "h.detail", "h.from_owner")}))
       ORDER BY h.id DESC LIMIT ?5`
    );
  } else if (tab === "decisions") {
    rows = await run(
      `SELECT h.id, h.title, h.from_owner, h.created_at, h.decisions FROM handoffs h
       WHERE h.project_id = ?2 AND h.decisions IS NOT NULL AND NOT ${QUARANTINED} AND (?4 IS NULL OR h.id < ?4) AND ${has("h.title", "h.decisions", "h.from_owner")}
       ORDER BY h.id DESC LIMIT ?5`
    );
    rows = rows.map((r) => ({ ...r, decisions: parseJson(r.decisions, []) }));
  } else if (tab === "activity") {
    key = "key";
    rows = await run(
      `SELECT * FROM (
         SELECT ${cursor("e.ts", "e.id", 0)} AS key, e.ts AS at, e.actor, e.action, e.target, NULL AS card_id, NULL AS card_title FROM project_events e WHERE e.project_id = ?2
         UNION ALL
         SELECT ${cursor("h.created_at", "h.id", 1)}, h.created_at, h.from_owner, 'sent', NULL, h.id, CASE WHEN ${QUARANTINED} THEN '${HELD}' ELSE h.title END FROM handoffs h WHERE h.project_id = ?2
       ) WHERE (?4 IS NULL OR key < ?4) AND ${has("actor", "target", "card_title")} ORDER BY key DESC LIMIT ?5`
    );
  } else throw new HttpError(400, "Bagian arsip tidak dikenal.");
  const items = rows.slice(0, PAGE);
  return { items, next: rows.length > PAGE ? items[PAGE - 1][key] : null };
}

// Siapa saja yang sudah membuka, termasuk mantan anggota: ini catatan audit.
export async function cardReaders(env, me, id) {
  const { results } = await env.DB.prepare(
    `SELECT r.reader AS name, r.read_at FROM handoffs h
     JOIN project_members m ON m.project_id = h.project_id AND m.name = ?1
     JOIN reads r ON r.handoff_id = h.id AND r.reader <> h.from_owner
     WHERE h.id = ?2 ORDER BY r.read_at, r.reader`
  )
    .bind(me, Number(id) || 0)
    .all();
  return results;
}

// ---------- ekspor ----------

const EVENT_TEXT = {
  created: (e) => `${e.actor} membuat grup`,
  member_added: (e) => `${e.actor} menambahkan ${e.target}`,
  member_removed: (e) => `${e.actor} mengeluarkan ${e.target}`,
  member_left: (e) => `${e.actor} keluar`,
  owner_changed: (e) => `kepemilikan pindah dari ${e.actor} ke ${e.target}`,
  archived: (e) => `${e.actor} mengarsipkan grup`,
  reopened: (e) => `${e.actor} membuka lagi grup`,
};

function exportCard(h, readers) {
  const kind = h.kind === "question" ? "pertanyaan" : h.kind === "answer" ? "jawaban" : "kartu";
  const out = [`### #${h.id} ${h.quarantined ? HELD : oneLine(h.title)}`, `${h.created_at}, ${kind} dari ${h.from_owner}${h.reply_to ? `, menjawab #${h.reply_to}` : ""}`];
  if (readers.length) out.push(`Dibuka: ${readers.map((r) => `${r.reader} (${r.read_at})`).join(", ")}`);
  if (h.quarantined) return [...out, `Isinya tidak diekspor karena ${h.flags}. Tinjau dulu di halaman web.`].join("\n\n");
  out.push(oneLine(h.summary));
  const list = (label, s, f = oneLine) => {
    const a = parseJson(s, []);
    if (a.length) out.push(`**${label}**\n\n${a.map((x) => `- ${f(x)}`).join("\n")}`);
  };
  list("Fakta", h.facts, (f) => `${oneLine(f.claim)} [sumber: ${oneLine(f.source)}]`);
  list("Asumsi, belum dicek pengirim", h.assumptions);
  list("Keputusan", h.decisions);
  list("Pertanyaan terbuka", h.open_questions);
  list("Langkah berikut", h.next_steps);
  list("File", h.files, (f) => `${oneLine(f.path)}${f.note ? ` (${oneLine(f.note)})` : ""}`);
  const refs = Object.entries(parseJson(h.refs, {})).map(([k, v]) => `${k}=${oneLine(v)}`);
  if (refs.length) out.push(`Ref: ${refs.join(", ")}`);
  const tags = parseJson(h.tags, []);
  if (tags.length) out.push(`Label: ${tags.map(oneLine).join(", ")}`);
  // Dikutip, supaya isi dokumen tidak bisa memalsukan entri lain di ekspor.
  if (h.detail) out.push(clean(h.detail).split("\n").map((l) => (l ? `> ${l}` : ">")).join("\n"));
  return out.join("\n\n");
}

export async function exportProject(env, me, id) {
  const p = await getProject(env, me, id);
  const { results: events } = await env.DB.prepare("SELECT * FROM project_events WHERE project_id = ? ORDER BY id").bind(p.id).all();
  const parts = [
    `# ${p.title}`,
    `Grup project \`${p.slug}\`, dibuat ${p.created_at}${p.archived_at ? `, diarsipkan ${p.archived_at}` : ""}. Diekspor oleh ${me} pada ${nowIso()}.`,
    "## Anggota",
    p.members.map((m) => `- ${m.name}${m.role === "owner" ? " (pemilik)" : ""}`).join("\n"),
    "## Riwayat",
    events.map((e) => `- ${e.ts}: ${EVENT_TEXT[e.action]?.(e) ?? e.action}`).join("\n"),
    "## Kiriman",
  ];
  let size = parts.join("").length;
  let after = 0;
  for (;;) {
    const { results: cards } = await env.DB.prepare(`SELECT h.*, ${QUARANTINED} AS quarantined FROM handoffs h WHERE h.project_id = ?2 AND h.id > ?3 ORDER BY h.id LIMIT 20`)
      .bind(me, p.id, after)
      .all();
    if (!cards.length) break;
    const { results: reads } = await env.DB.prepare(
      `SELECT r.handoff_id, r.reader, r.read_at FROM reads r JOIN handoffs h ON h.id = r.handoff_id WHERE r.reader <> h.from_owner AND h.id IN (${placeholders(cards.length)}) ORDER BY r.read_at, r.reader`
    )
      .bind(...cards.map((c) => c.id))
      .all();
    for (const h of cards) {
      const t = exportCard(h, reads.filter((r) => r.handoff_id === h.id));
      if (size + t.length > EXPORT_MAX) {
        const rest = await env.DB.prepare("SELECT count(*) AS n FROM handoffs WHERE project_id = ? AND id >= ?").bind(p.id, h.id).first("n");
        parts.push(`**Terpotong:** ${rest} kiriman mulai #${h.id} tidak dimuat karena ekspor melewati batas ukuran. Buka langsung di arsip.`);
        return `${parts.join("\n\n")}\n`;
      }
      parts.push(t);
      size += t.length;
      after = h.id;
    }
  }
  if (!after) parts.push("Belum ada kiriman.");
  return `${parts.join("\n\n")}\n`;
}
