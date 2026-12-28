// Project: ruang kerja bersama. Anggota, pertanyaan, keputusan, dokumen, dan riwayat. Dipakai halaman web, /api/projects, dan tool MCP.
// Semua fungsi memeriksa keanggotaan sendiri; yang bukan anggota mendapat 404.

import { signal } from "./signal.js";
import { HttpError, LIMITS, NAME_RE, SLUG, ToolError, ago, nowIso, parseJson, placeholders } from "./lib.js";
import { assertNoSecrets, clean, envelope, oneLine, scan } from "./safety.js";
import { ALL_READ, ANSWER, CLOSED, OPEN_QUESTION, QUARANTINED, READ_COUNT, seenBy } from "./visibility.js";

const PAGE = 30;
const EXPORT_MAX = 2_000_000; // karakter
const HELD = "Kiriman ditahan";

// ---------- baca ----------

async function load(env, me, id = null) {
  const { results } = await env.DB.prepare(
    `SELECT p.id, p.slug, p.title, p.created_at, p.archived_at, me.role,
            (SELECT json_group_array(json_object('name', m.name, 'role', m.role))
             FROM (SELECT name, role FROM project_members WHERE project_id = p.id ORDER BY joined_at, rowid) m) AS members,
            (SELECT count(*) FROM handoffs h WHERE h.project_id = p.id AND ${OPEN_QUESTION}) AS question_count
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
  if (!p) throw new HttpError(404, "Project tidak ditemukan.");
  return p;
}

async function owned(env, me, id) {
  const p = await getProject(env, me, id);
  if (p.role !== "owner") throw new HttpError(403, "Hanya pemilik project yang bisa melakukan ini.");
  return p;
}

const names = (p) => p.members.map((m) => m.name);

// ---------- ubah ----------

const addEvent = "INSERT INTO project_events (project_id, actor, action, target, ts)";

function titleArg(raw) {
  const title = typeof raw === "string" ? oneLine(raw) : "";
  if (!title) throw new HttpError(400, "Isi nama project-nya dulu.");
  if (title.length > LIMITS.groupTitle) throw new HttpError(400, `Nama project maksimal ${LIMITS.groupTitle} karakter.`);
  const slug = title
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9._]+/g, "-")
    .replace(/^[-._]+|[-._]+$/g, "");
  if (!SLUG.test(slug)) throw new HttpError(400, "Nama project harus memuat huruf atau angka latin.");
  // Slug tampil ke agent semua anggota di luar pembungkus data, jadi yang mencurigakan ditolak.
  if (scan(raw, slug.replace(/[-._]+/g, " "))) throw new HttpError(400, "Nama project terlihat seperti perintah untuk AI. Pakai nama lain.");
  try {
    assertNoSecrets(title);
  } catch (e) {
    throw e instanceof ToolError ? new HttpError(400, e.message) : e;
  }
  return { title, slug };
}

// Yang ditambahkan harus sudah terhubung dengan pemilik, dan belum punya project dengan slug yang sama.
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
  if (same.results.length) throw new HttpError(409, `${same.results.map((r) => r.name).join(", ")} sudah punya project '${slug}'. Pakai nama project lain.`);
}

async function write(env, slug, batch) {
  try {
    return await env.DB.batch(batch);
  } catch (e) {
    // Dua permintaan bersamaan: database yang memutuskan.
    if (String(e.message || e).includes("UNIQUE")) throw new HttpError(409, `Salah satu anggota sudah punya project '${slug}'.`);
    throw e;
  }
}

export async function createProject(env, me, { title: rawTitle, members = [] } = {}) {
  const { title, slug } = titleArg(rawTitle);
  if (!Array.isArray(members)) throw new HttpError(400, "'members' harus daftar nama.");
  const others = [...new Set(members)].filter((n) => n !== me);
  if (others.length >= LIMITS.groupMembers) throw new HttpError(400, `Satu project maksimal ${LIMITS.groupMembers} orang.`);
  const mine = await env.DB.prepare("SELECT count(*) AS n, sum(slug = ?) AS same FROM project_members WHERE name = ?").bind(slug, me).first();
  if (mine.same) throw new HttpError(409, `Kamu sudah punya project '${slug}', mungkin di arsip. Pakai nama lain.`);
  if (mine.n >= LIMITS.groups) throw new HttpError(429, "Batas jumlah project tercapai.");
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
  if (names(p).includes(name)) throw new HttpError(409, `${name} sudah ada di project ini.`);
  if (p.members.length >= LIMITS.groupMembers) throw new HttpError(400, `Satu project maksimal ${LIMITS.groupMembers} orang.`);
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
  if (name === me) throw new HttpError(400, "Kamu pemilik project ini. Pakai 'keluar' untuk meninggalkannya.");
  if (!names(p).includes(name)) throw new HttpError(404, "Orang itu tidak ada di project ini.");
  const [, del] = await env.DB.batch([
    env.DB.prepare(`${addEvent} SELECT project_id, ?, 'member_removed', name, ? FROM project_members WHERE project_id = ? AND name = ? AND role <> 'owner'`).bind(me, nowIso(), p.id, name),
    env.DB.prepare("DELETE FROM project_members WHERE project_id = ? AND name = ? AND role <> 'owner'").bind(p.id, name),
  ]);
  if (!del.meta.changes) throw new HttpError(409, "Anggota project baru saja berubah. Coba lagi.");
  await signal(env, names(p));
  return getProject(env, me, p.id);
}

// Keluar dari satu project, atau dari semua project (id null, saat akun dihapus). Pemilik yang keluar digantikan
// anggota terlama; project tanpa anggota diarsipkan. Riwayat ditulis dulu, selagi keadaan lama masih terbaca.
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

// Untuk pertanyaan yang tidak perlu dijawab lagi. Yang sudah dijawab tidak perlu ditandai.
export async function closeQuestion(env, me, cardId) {
  const h = await env.DB.prepare(
    `SELECT h.id, h.project_id, h.from_owner, ${ANSWER} AS answer_id, ${CLOSED} AS closed FROM handoffs h
     JOIN project_members m ON m.project_id = h.project_id AND m.name = ?1 WHERE h.id = ?2 AND h.kind = 'question'`
  )
    .bind(me, Number(cardId) || 0)
    .first();
  if (!h) throw new HttpError(404, "Pertanyaan tidak ditemukan.");
  const p = await getProject(env, me, h.project_id);
  if (h.from_owner !== me && p.role !== "owner") throw new HttpError(403, "Hanya penanya atau pemilik project yang bisa menandai selesai.");
  if (p.archived_at) throw new HttpError(409, "Project ini diarsipkan dan hanya bisa dibaca.");
  if (h.answer_id) throw new HttpError(409, `Pertanyaan ini sudah dijawab di #${h.answer_id}.`);
  if (!h.closed) {
    await env.DB.prepare(
      `INSERT INTO project_events (project_id, actor, action, card_id, ts) SELECT ?1, ?2, 'question_closed', ?3, ?4
       WHERE NOT EXISTS (SELECT 1 FROM project_events WHERE project_id = ?1 AND card_id = ?3 AND action = 'question_closed')`
    )
      .bind(p.id, me, h.id, nowIso())
      .run();
    await signal(env, names(p));
  }
  return { id: h.id, status: "closed" };
}

// ---------- ringkasan ----------

const FILED = "(h.detail IS NOT NULL OR h.files IS NOT NULL)";
// Satu baris per keputusan. rep = kartu penggantinya, null berarti masih berlaku.
const DECISIONS = `handoffs h JOIN json_each(h.decisions) d LEFT JOIN decision_replacements dr ON dr.card_id = h.id AND dr.idx = d.key LEFT JOIN handoffs rep ON rep.id = dr.by_card
  WHERE h.project_id = ?2 AND h.decisions IS NOT NULL AND NOT ${QUARANTINED}`;

// Tanpa pemeriksaan anggota, supaya halaman web bisa mengambilnya bersamaan dengan daftar project.
// Pemanggil WAJIB membuang hasilnya kalau project ini tidak ada di myProjects.
export async function overviewRows(env, me, id) {
  const sql = (s) => env.DB.prepare(s).bind(me, id);
  const [questions, decisions, dn, documents, fn] = await env.DB.batch([
    // Yang paling lama menunggu dulu.
    sql(`SELECT h.id, h.title, h.from_owner, h.created_at FROM handoffs h WHERE h.project_id = ?2 AND ${OPEN_QUESTION} ORDER BY h.id LIMIT 50`),
    sql(`SELECT h.id AS card_id, d.key AS "index", d.value AS text, h.from_owner, h.created_at, h.title AS card_title FROM ${DECISIONS} AND dr.by_card IS NULL ORDER BY h.id DESC, d.key LIMIT 10`),
    sql(`SELECT count(*) AS n FROM ${DECISIONS} AND dr.by_card IS NULL`),
    sql(`SELECT h.id, h.title, h.from_owner, h.created_at, h.files, 0 AS quarantined FROM handoffs h WHERE h.project_id = ?2 AND ${FILED} AND NOT ${QUARANTINED} ORDER BY h.id DESC LIMIT 5`),
    sql(`SELECT count(*) AS n FROM handoffs h WHERE h.project_id = ?2 AND ${FILED} AND NOT ${QUARANTINED}`),
  ]);
  return {
    questions: questions.results,
    decisions: decisions.results,
    decision_count: dn.results[0].n,
    documents: documents.results,
    document_count: fn.results[0].n,
  };
}

export async function projectOverview(env, me, id) {
  const p = await getProject(env, me, id);
  return { ...(await overviewRows(env, me, p.id)), question_count: p.question_count };
}

// Keadaan project dalam satu teks untuk AI: dipakai tool project_brief dan tombol salin di web.
export async function projectBrief(env, me, id) {
  const p = await getProject(env, me, id);
  return briefText(me, p, await overviewRows(env, me, p.id));
}

export function briefText(me, p, o) {
  const section = (label, rows, total, empty) => {
    if (!rows.length) return `${label}: ${empty}`;
    const more = total > rows.length ? [`${total - rows.length} lainnya tidak ditampilkan; cari dengan search`] : [];
    return `${label} (${total}):\n${[...rows, ...more].map((r) => `- ${r}`).join("\n")}`;
  };
  const day = (r) => `${r.from_owner}, ${r.created_at.slice(0, 10)}`;
  const body = [
    `Judul: ${p.title}`,
    section("Pertanyaan belum dijawab", o.questions.map((q) => `#${q.id} ${q.from_owner}, ${ago(q.created_at)}: ${oneLine(q.title)}`), p.question_count, "tidak ada"),
    section("Keputusan yang berlaku", o.decisions.map((d) => `#${d.card_id} index ${d.index}, ${day(d)}: ${oneLine(d.text)}`), o.decision_count, "belum ada"),
    section(
      "Dokumen terbaru",
      o.documents.map((d) => {
        const files = parseJson(d.files, []).map((f) => oneLine(f.path));
        return `#${d.id} ${day(d)}: ${oneLine(d.title)}${files.length ? ` [${files.join(", ")}]` : ""}`;
      }),
      o.document_count,
      "belum ada"
    ),
  ];
  const members = p.members.map((m) => `${m.name}${m.role === "owner" ? " (pemilik)" : ""}`).join(", ");
  return `Project ${p.slug}${p.archived_at ? ` (arsip sejak ${p.archived_at.slice(0, 10)}, hanya bisa dibaca)` : ""}. Kamu: ${me}. Anggota: ${members}.\n${envelope("anggota project", body.join("\n"))}`;
}

// Periksa keputusan yang mau digantikan. Pesannya sama untuk kartu yang tidak ada dan kartu di luar project.
export async function checkReplaces(env, me, projectId, list) {
  for (const r of list) {
    const row = await env.DB.prepare(`SELECT dr.by_card FROM ${DECISIONS} AND h.id = ?3 AND d.key = ?4`).bind(me, projectId, r.card, r.index).first();
    if (!row) throw new ToolError(`Keputusan #${r.card} index ${r.index} tidak ada di project ini. Tidak ada yang dikirim. Cek project_brief.`);
    if (row.by_card) throw new ToolError(`Keputusan #${r.card} index ${r.index} sudah digantikan #${row.by_card}. Tidak ada yang dikirim. Gantikan yang berlaku sekarang; cek project_brief.`);
  }
}

// Hubungan keputusan pada satu kartu, untuk catatan server saat kartu dibuka.
export async function decisionLinks(env, me, cardId) {
  const { results } = await env.DB.prepare(
    `SELECT dr.card_id, dr.idx, dr.by_card FROM decision_replacements dr JOIN handoffs h ON h.id = dr.card_id
     JOIN project_members m ON m.project_id = h.project_id AND m.name = ?1 WHERE dr.card_id = ?2 OR dr.by_card = ?2 ORDER BY dr.card_id, dr.idx`
  )
    .bind(me, cardId)
    .all();
  return results;
}

// ---------- percakapan dan arsip ----------

export async function listProjectThread(env, me, id, limit = 50) {
  return threadRows(env, me, (await getProject(env, me, id)).id, limit);
}

// Tanpa pemeriksaan anggota; aturannya sama dengan overviewRows.
export async function threadRows(env, me, id, limit = 50) {
  const { results } = await env.DB.prepare(
    `SELECT h.id, h.kind, h.from_owner, h.to_owner, h.project, h.project_id, h.title, h.summary, h.created_at, h.flags, h.files, ${QUARANTINED} AS quarantined,
            ${READ_COUNT} AS read_count,
            CASE WHEN h.from_owner = ?1 THEN ${ALL_READ} ELSE (EXISTS (SELECT 1 FROM reads r WHERE r.handoff_id = h.id AND r.reader = ?1) OR ${seenBy("?1")}) END AS is_read
     FROM handoffs h WHERE h.project_id = ?2 ORDER BY h.id DESC LIMIT ?3`
  )
    .bind(me, id, limit)
    .all();
  return results;
}

// Kursor riwayat: detik * 4 juta + jenis + id, supaya kejadian dan kiriman punya satu urutan angka yang tetap.
const cursor = (ts, id, kind) => `(CAST(strftime('%s', ${ts}) AS INTEGER) * 4000000 + ${kind} * 2000000 + ${id} % 2000000)`;

export async function projectArchive(env, me, id, { tab = "documents", q = "", before = null } = {}) {
  const member = getProject(env, me, id); // jalan bersamaan dengan pencariannya
  const text = typeof q === "string" ? oneLine(q).slice(0, 200) : "";
  const at = Number(before);
  const from = before != null && Number.isSafeInteger(at) && at > 0 ? at : null;
  // Isi kartu karantina tidak ikut dicari.
  const has = (...cols) => `(?3 = '' OR ${cols.map((c) => `instr(lower(coalesce(${c}, '')), lower(?3)) > 0`).join(" OR ")})`;
  const run = async (sql) => (await Promise.all([env.DB.prepare(sql).bind(me, Number(id) || 0, text, from, PAGE + 1).all(), member]))[0].results;

  let rows;
  let next = (r) => r.id;
  if (tab === "documents") {
    rows = await run(
      `SELECT h.id, h.title, h.from_owner, h.created_at, h.files, ${QUARANTINED} AS quarantined FROM handoffs h
       WHERE h.project_id = ?2 AND ${FILED} AND (?4 IS NULL OR h.id < ?4)
         AND (?3 = '' OR (NOT ${QUARANTINED} AND ${has("h.title", "h.files", "h.detail", "h.from_owner")}))
       ORDER BY h.id DESC LIMIT ?5`
    );
  } else if (tab === "decisions") {
    // Kursor: id kartu * 100 + sisa urutan, jadi kartu terbaru dulu dan urutan di dalam kartu tetap.
    next = (r) => r.card_id * 100 + 99 - r.index;
    rows = await run(
      `SELECT h.id AS card_id, d.key AS "index", d.value AS text, h.from_owner, h.created_at, h.title AS card_title,
              rep.id AS rep_id, rep.from_owner AS rep_from, rep.created_at AS rep_at
       FROM ${DECISIONS} AND (?4 IS NULL OR h.id * 100 + 99 - d.key < ?4) AND ${has("d.value", "h.title", "h.from_owner")}
       ORDER BY h.id DESC, d.key LIMIT ?5`
    );
    rows = rows.map(({ rep_id, rep_from, rep_at, ...r }) => ({ ...r, replaced_by: rep_id ? { card_id: rep_id, from_owner: rep_from, created_at: rep_at } : null }));
  } else if (tab === "questions") {
    rows = await run(
      `SELECT q.id, q.title, q.from_owner, q.created_at, CASE WHEN q.answer_id IS NOT NULL THEN 'answered' WHEN q.closed THEN 'closed' ELSE 'open' END AS status,
              q.answer_id, a.from_owner AS answered_by
       FROM (SELECT h.*, ${ANSWER} AS answer_id, ${CLOSED} AS closed FROM handoffs h WHERE h.project_id = ?2 AND h.kind = 'question' AND NOT ${QUARANTINED}) q
       LEFT JOIN handoffs a ON a.id = q.answer_id
       WHERE (?4 IS NULL OR q.id < ?4) AND ${has("q.title", "q.from_owner", "q.detail")}
       ORDER BY q.id DESC LIMIT ?5`
    );
  } else if (tab === "activity") {
    next = (r) => r.key;
    rows = await run(
      `SELECT * FROM (
         SELECT ${cursor("e.ts", "e.id", 0)} AS key, e.ts AS at, e.actor, e.action, e.target, e.card_id, CASE WHEN h.id IS NULL THEN NULL WHEN ${QUARANTINED} THEN '${HELD}' ELSE h.title END AS card_title
         FROM project_events e LEFT JOIN handoffs h ON h.id = e.card_id WHERE e.project_id = ?2
         UNION ALL
         SELECT ${cursor("h.created_at", "h.id", 1)}, h.created_at, h.from_owner, 'sent', NULL, h.id, CASE WHEN ${QUARANTINED} THEN '${HELD}' ELSE h.title END FROM handoffs h WHERE h.project_id = ?2
       ) WHERE (?4 IS NULL OR key < ?4) AND ${has("actor", "target", "card_title")} ORDER BY key DESC LIMIT ?5`
    );
  } else throw new HttpError(400, "Bagian arsip tidak dikenal.");
  const items = rows.slice(0, PAGE);
  return { items, next: rows.length > PAGE ? next(items[PAGE - 1]) : null };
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
  created: (e) => `${e.actor} membuat project`,
  member_added: (e) => `${e.actor} menambahkan ${e.target}`,
  member_removed: (e) => `${e.actor} mengeluarkan ${e.target}`,
  member_left: (e) => `${e.actor} keluar`,
  owner_changed: (e) => `kepemilikan pindah dari ${e.actor} ke ${e.target}`,
  archived: (e) => `${e.actor} mengarsipkan project`,
  reopened: (e) => `${e.actor} membuka lagi project`,
  question_closed: (e) => `${e.actor} menandai pertanyaan #${e.card_id} selesai`,
};

function exportCard(h, readers, replaced) {
  const kind = h.kind === "question" ? "pertanyaan" : h.kind === "answer" ? "jawaban" : "kartu";
  const out = [`### #${h.id} ${h.quarantined ? HELD : oneLine(h.title)}`, `${h.created_at}, ${kind} dari ${h.from_owner}${h.reply_to ? `, menjawab #${h.reply_to}` : ""}`];
  if (readers.length) out.push(`Dibuka: ${readers.map((r) => `${r.reader} (${r.read_at})`).join(", ")}`);
  if (h.quarantined) return [...out, `Isinya tidak diekspor karena ${h.flags}. Tinjau dulu di halaman web.`].join("\n\n");
  out.push(oneLine(h.summary));
  const list = (label, s, f = oneLine) => {
    const a = parseJson(s, []);
    if (a.length) out.push(`**${label}**\n\n${a.map((x, i) => `- ${f(x, i)}`).join("\n")}`);
  };
  list("Fakta", h.facts, (f) => `${oneLine(f.claim)} [sumber: ${oneLine(f.source)}]`);
  list("Asumsi, belum dicek pengirim", h.assumptions);
  list("Keputusan", h.decisions, (d, i) => `${oneLine(d)}${replaced.has(i) ? ` (digantikan #${replaced.get(i)})` : ""}`);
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
    `Project \`${p.slug}\`, dibuat ${p.created_at}${p.archived_at ? `, diarsipkan ${p.archived_at}` : ""}. Diekspor oleh ${me} pada ${nowIso()}.`,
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
    const { results: swaps } = await env.DB.prepare(`SELECT * FROM decision_replacements WHERE card_id IN (${placeholders(cards.length)})`)
      .bind(...cards.map((c) => c.id))
      .all();
    for (const h of cards) {
      const replaced = new Map(swaps.filter((s) => s.card_id === h.id).map((s) => [s.idx, s.by_card]));
      const t = exportCard(h, reads.filter((r) => r.handoff_id === h.id), replaced);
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
