// Project: ruang kerja bersama. Anggota, pertanyaan, keputusan, dokumen, dan riwayat. Dipakai halaman web, /api/projects, dan tool MCP.
// Semua fungsi memeriksa keanggotaan sendiri; yang bukan anggota mendapat 404.

import { signal } from "./signal.js";
import { HttpError, LIMITS, NAME_RE, SLUG, ToolError, ago, nowIso, parseJson, placeholders } from "./lib.js";
import { assertNoSecrets, clean, envelope, oneLine, scan } from "./safety.js";
import { ANSWER, ASKS, CLOSED, OPEN_QUESTION, QUARANTINED, UNREAD, freshOf, readable } from "./visibility.js";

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

// Untuk pertanyaan yang sudah terjawab di tempat lain. close = false membukanya lagi. Yang sudah dibalas tidak perlu ditandai.
export async function closeQuestion(env, me, cardId, close = true) {
  const h = await env.DB.prepare(
    `SELECT h.id, h.project_id, h.from_owner, ${ANSWER} AS answer_id, ${CLOSED} AS closed FROM handoffs h
     JOIN project_members m ON m.project_id = h.project_id AND m.name = ?1 WHERE h.id = ?2 AND ${ASKS}`
  )
    .bind(me, Number(cardId) || 0)
    .first();
  if (!h) throw new HttpError(404, "Pertanyaan tidak ditemukan.");
  const p = await getProject(env, me, h.project_id);
  if (h.from_owner !== me && p.role !== "owner") throw new HttpError(403, "Hanya penanya atau pemilik project yang bisa menandainya.");
  if (p.archived_at) throw new HttpError(409, "Project ini diarsipkan dan hanya bisa dibaca.");
  if (h.answer_id) throw new HttpError(409, `Pertanyaan ini sudah dijawab di #${h.answer_id}.`);
  // Diperiksa lagi di dalam INSERT, supaya dua klik berbarengan hanya tercatat sekali.
  const { meta } = await env.DB.prepare(
    `INSERT INTO project_events (project_id, actor, action, card_id, ts) SELECT ?1, ?2, ?3, h.id, ?5 FROM handoffs h WHERE h.id = ?4 AND ${CLOSED} <> ?6`
  )
    .bind(p.id, me, close ? "question_closed" : "question_reopened", h.id, nowIso(), close ? 1 : 0)
    .run();
  if (meta.changes) await signal(env, names(p));
  return { id: h.id, status: close ? "closed" : "open" };
}

// ---------- ringkasan ----------

// Konteks dan dokumen: semua kiriman selain pertanyaan, jawaban singkat, dan keputusan tanpa penjelasan.
const FILED = "(h.kind <> 'question' AND (h.detail IS NOT NULL OR h.files IS NOT NULL OR (h.kind = 'handoff' AND h.decisions IS NULL)))";
// Satu baris per keputusan. rep = kartu penggantinya, null berarti masih berlaku.
const DECISIONS = `handoffs h JOIN json_each(h.decisions) d LEFT JOIN decision_replacements dr ON dr.card_id = h.id AND dr.idx = d.key LEFT JOIN handoffs rep ON rep.id = dr.by_card
  LEFT JOIN handoffs q ON q.id = h.reply_to AND ${readable("q")}
  WHERE h.project_id = ?2 AND h.decisions IS NOT NULL AND NOT ${QUARANTINED}`;

// Yang dijawab kartu ini: alasan sebuah keputusan ada.
const ASKED = "q.id AS asked_id, q.title AS asked_title, q.from_owner AS asked_by, q.kind AS asked_kind";
// Ada satu file dokumen utuh, bukan sekadar daftar file yang dirujuk. Sama dengan docName di web.js.
const PATH = "lower(json_extract(h.files, '$[0].path'))";
const IS_DOC = `(json_array_length(h.files) = 1 AND json_extract(h.files, '$[0].note') IS NULL AND (${PATH} LIKE '%.md' OR ${PATH} LIKE '%.markdown' OR ${PATH} LIKE '%.txt'))`;

// ---------- kategori ----------

const CATEGORIES = `SELECT min(h.category) AS name, count(*) AS n FROM handoffs h WHERE h.project_id = ?2 AND h.category IS NOT NULL AND NOT ${QUARANTINED} GROUP BY h.category COLLATE NOCASE ORDER BY h.category COLLATE NOCASE`;
// Seperti overviewRows: pemanggil wajib memastikan keanggotaan.
export const categoriesOf = async (env, me, id) => (await env.DB.prepare(CATEGORIES).bind(me, id).all()).results;

// Pakai ejaan yang sudah ada, dan batasi jumlahnya. known ikut bertambah, supaya satu permintaan berisi banyak kartu tetap terhitung.
export function pickCategory(known, raw) {
  if (raw != null && typeof raw !== "string") throw new ToolError("Kategori harus teks.");
  const name = oneLine(raw || "").trim();
  if (!name) return null;
  if (name.length > LIMITS.category || !/[\p{L}\p{N}]/u.test(name)) throw new ToolError(`Kategori maksimal ${LIMITS.category} karakter, mis. Login atau Pembayaran.`);
  const same = known.find((c) => c.name.toLowerCase() === name.toLowerCase());
  if (same) return same.name;
  if (known.length >= LIMITS.categories) throw new ToolError(`Project ini sudah punya ${LIMITS.categories} kategori. Pakai salah satu: ${known.map((c) => c.name).join(", ")}.`);
  assertNoSecrets(name);
  const flags = scan(name);
  if (flags) throw new ToolError(`Kategori ditolak: isinya ${flags}.`);
  known.push({ name, n: 0 });
  return name;
}

// Semua kartu yang bisa diberi kategori, yang belum punya dulu.
export async function categoryCards(env, me, id, limit = 100) {
  const p = await getProject(env, me, id);
  const { results } = await env.DB.prepare(
    `SELECT h.id, h.kind, h.title, h.from_owner, h.created_at, h.files, h.decisions, h.category, length(coalesce(h.detail, '')) AS dlen
     FROM handoffs h WHERE h.project_id = ?2 AND NOT ${QUARANTINED} ORDER BY h.category IS NOT NULL, h.id DESC LIMIT ?3`
  )
    .bind(me, p.id, limit)
    .all();
  return results;
}

// items: [{ card, category, was }]. was = kategori yang dilihat pengirim; kalau sudah diubah orang lain, tidak ditimpa.
export async function categorize(env, me, id, items) {
  const p = await getProject(env, me, id);
  if (p.archived_at) throw new HttpError(409, "Project ini diarsipkan dan hanya bisa dibaca.");
  // Kategori yang tidak lagi dipakai setelah perubahan ini tidak ikut memenuhi batas.
  const changed = JSON.stringify(items.map((i) => i.card));
  const { results: known } = await env.DB.prepare(
    `SELECT min(category) AS name, count(*) AS n FROM handoffs WHERE project_id = ?1 AND category IS NOT NULL AND id NOT IN (SELECT value FROM json_each(?2)) GROUP BY category COLLATE NOCASE`
  )
    .bind(p.id, changed)
    .all();
  const rows = items.map((i) => ({ ...i, category: pickCategory(known, i.category) }));
  if (!rows.length) return 0;
  const data = JSON.stringify(rows.map((i) => ({ card: i.card, category: i.category, guard: i.was === undefined ? 0 : 1, was: i.was || "" })));
  const { results } = await env.DB.prepare(
    `UPDATE handoffs AS h SET category = json_extract(j.value, '$.category') FROM json_each(?3) j
     WHERE h.id = json_extract(j.value, '$.card') AND h.project_id = ?2 AND NOT ${QUARANTINED}
       AND h.category IS NOT json_extract(j.value, '$.category')
       AND (json_extract(j.value, '$.guard') = 0 OR coalesce(h.category, '') = json_extract(j.value, '$.was')) RETURNING id`
  )
    .bind(me, p.id, data)
    .all();
  if (results.length) {
    await env.DB.prepare(`${addEvent} VALUES (?, ?, 'categorized', ?, ?)`).bind(p.id, me, String(results.length), nowIso()).run();
    await signal(env, names(p));
  }
  return results.length;
}

// ---------- keadaan sekarang ----------

// Tanpa pemeriksaan anggota, supaya halaman web bisa mengambilnya bersamaan dengan daftar project.
// Pemanggil WAJIB membuang hasilnya kalau project ini tidak ada di myProjects.
export async function overviewRows(env, me, id) {
  const sql = (s) => env.DB.prepare(s).bind(me, id);
  const [questions, decisions, dn, documents, fn, last, categories, news, nn, cards] = await env.DB.batch([
    // Yang paling lama menunggu dulu.
    sql(`SELECT h.id, h.kind, h.title, h.summary, h.detail, h.ask_to, h.open_questions, h.from_owner, h.created_at, h.category, ${UNREAD} AS fresh FROM handoffs h WHERE h.project_id = ?2 AND ${OPEN_QUESTION} ORDER BY h.id LIMIT 50`),
    sql(`SELECT h.id AS card_id, d.key AS "index", d.value AS text, h.from_owner, h.created_at, h.title AS card_title, h.category, ${UNREAD} AS fresh, ${ASKED} FROM ${DECISIONS} AND dr.by_card IS NULL ORDER BY h.id DESC, d.key LIMIT 40`),
    sql(`SELECT count(*) AS n FROM ${DECISIONS} AND dr.by_card IS NULL`),
    sql(`SELECT h.id, h.title, h.from_owner, h.created_at, h.files, h.category, 0 AS quarantined, ${UNREAD} AS fresh FROM handoffs h WHERE h.project_id = ?2 AND ${FILED} AND NOT ${QUARANTINED} ORDER BY h.id DESC LIMIT 6`),
    sql(`SELECT count(*) AS n FROM handoffs h WHERE h.project_id = ?2 AND ${FILED} AND NOT ${QUARANTINED}`),
    sql("SELECT max(id) AS id FROM handoffs h WHERE h.project_id = ?2 AND h.from_owner <> ?1"),
    sql(CATEGORIES),
    // Semua yang belum saya buka, apa pun jenisnya. Yang ditahan ikut, tanpa judulnya.
    sql(`SELECT h.id, h.kind, CASE WHEN ${QUARANTINED} THEN '${HELD}' ELSE h.title END AS title, h.from_owner, h.created_at, h.files, h.decisions, length(coalesce(h.detail, '')) AS dlen, ${QUARANTINED} AS quarantined, ${ASKED}
         FROM handoffs h LEFT JOIN handoffs q ON q.id = h.reply_to AND ${readable("q")} WHERE h.project_id = ?2 AND ${UNREAD} ORDER BY h.id DESC LIMIT 10`),
    sql(`SELECT count(*) AS n FROM handoffs h WHERE h.project_id = ?2 AND ${UNREAD}`),
    // Bahan gambar di ringkasan: isi tiap topik dan urutan kiriman.
    sql(`SELECT h.id, h.kind, h.title, h.from_owner, h.reply_to, h.created_at, h.category, h.files, h.ask_to, length(coalesce(h.detail, '')) AS dlen, h.open_questions IS NOT NULL AS asks, ${OPEN_QUESTION} AS pending, ${FILED} AS filed,
         coalesce(json_array_length(h.decisions), 0) - (SELECT count(*) FROM decision_replacements r WHERE r.card_id = h.id) AS decided, h.decisions IS NOT NULL AS decisions
         FROM handoffs h WHERE h.project_id = ?2 AND NOT ${QUARANTINED} ORDER BY h.id DESC LIMIT 300`),
  ]);
  return {
    questions: questions.results,
    decisions: decisions.results,
    decision_count: dn.results[0].n,
    documents: documents.results,
    document_count: fn.results[0].n,
    last_id: last.results[0].id || 0,
    categories: categories.results,
    news: news.results,
    news_count: nn.results[0].n,
    cards: cards.results,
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
  const cat = (r) => (r.category ? ` [${oneLine(r.category)}]` : "");
  const body = [
    `Judul: ${p.title}`,
    ...(o.categories.length ? [`Kategori: ${o.categories.map((c) => `${oneLine(c.name)} (${c.n})`).join(", ")}`] : []),
    section("Pertanyaan belum dijawab", o.questions.map((q) => `#${q.id} ${q.from_owner}${q.ask_to ? ` untuk ${q.ask_to}` : ""}, ${ago(q.created_at)}${cat(q)}: ${oneLine(q.title)}${q.open_questions ? ` (berisi ${parseJson(q.open_questions, []).length} pertanyaan, buka kartunya)` : ""}`), p.question_count, "tidak ada"),
    section("Keputusan yang berlaku", o.decisions.map((d) => `#${d.card_id} index ${d.index}, ${day(d)}${cat(d)}${d.asked_id ? `, menjawab #${d.asked_id}` : ""}: ${oneLine(d.text)}`), o.decision_count, "belum ada"),
    section(
      "Dokumen terbaru",
      o.documents.map((d) => {
        const files = parseJson(d.files, []).map((f) => oneLine(f.path));
        return `#${d.id} ${day(d)}${cat(d)}: ${oneLine(d.title)}${files.length ? ` [${files.join(", ")}]` : ""}`;
      }),
      o.document_count,
      "belum ada"
    ),
  ];
  const members = p.members.map((m) => `${m.name}${m.role === "owner" ? " (pemilik)" : ""}`).join(", ");
  return `Project ${p.slug}${p.archived_at ? ` (arsip sejak ${p.archived_at.slice(0, 10)}, hanya bisa dibaca)` : ""}. Kamu: ${me}. Anggota: ${members}.\n${envelope("anggota project", body.join("\n"))}`;
}

// Periksa keputusan yang mau digantikan. Pesannya sama untuk kartu yang tidak ada dan kartu di luar project.
// Mengembalikan kategori keputusan lama, supaya penggantinya tetap di tempat yang sama.
export async function checkReplaces(env, me, projectId, list) {
  let category = null;
  for (const r of list) {
    const row = await env.DB.prepare(`SELECT dr.by_card, h.category FROM ${DECISIONS} AND h.id = ?3 AND d.key = ?4`).bind(me, projectId, r.card, r.index).first();
    if (!row) throw new ToolError(`Keputusan #${r.card} index ${r.index} tidak ada di project ini. Tidak ada yang dikirim. Cek project_brief.`);
    if (row.by_card) throw new ToolError(`Keputusan #${r.card} index ${r.index} sudah digantikan #${row.by_card}. Tidak ada yang dikirim. Gantikan yang berlaku sekarang; cek project_brief.`);
    category ??= row.category;
  }
  return category;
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

// Kursor riwayat: detik * 4 juta + jenis + id, supaya kejadian dan kiriman punya satu urutan angka yang tetap.
const cursor = (ts, id, kind) => `(CAST(strftime('%s', ${ts}) AS INTEGER) * 4000000 + ${kind} * 2000000 + ${id} % 2000000)`;

// Tiap bagian: satu baris per item, dengan kolom key (urutan), who, status, dan category untuk disaring.
// ?3 = kata yang dicari. Isi kartu karantina tidak ikut dicari.
const has = (...cols) => `(?3 = '' OR ${cols.map((c) => `instr(lower(coalesce(${c}, '')), lower(?3)) > 0`).join(" OR ")})`;
const ARCHIVE = {
  documents: `SELECT h.id AS key, ${UNREAD} AS fresh, h.id, h.title, h.from_owner, h.from_owner AS who, h.created_at, h.files, ${QUARANTINED} AS quarantined,
      CASE WHEN ${QUARANTINED} THEN NULL ELSE h.category END AS category, CASE WHEN ${QUARANTINED} THEN 'held' WHEN ${IS_DOC} THEN 'doc' ELSE 'note' END AS status
    FROM handoffs h WHERE h.project_id = ?2 AND ${FILED} AND (?3 = '' OR (NOT ${QUARANTINED} AND ${has("h.title", "h.files", "h.detail", "h.from_owner")}))`,
  // key: id kartu * 100 + sisa urutan, jadi kartu terbaru dulu dan urutan di dalam kartu tetap.
  decisions: `SELECT h.id * 100 + 99 - d.key AS key, ${UNREAD} AS fresh, h.id AS card_id, d.key AS "index", d.value AS text, h.from_owner, h.from_owner AS who, h.created_at, h.title AS card_title, h.category, ${ASKED},
      rep.id AS rep_id, rep.from_owner AS rep_from, rep.created_at AS rep_at, CASE WHEN rep.id IS NULL THEN 'active' ELSE 'replaced' END AS status
    FROM ${DECISIONS} AND ${has("d.value", "h.title", "h.from_owner", "q.title")}`,
  // Yang belum dijawab selalu di atas.
  questions: `SELECT CASE WHEN q.answer_id IS NULL AND NOT q.closed THEN 1000000000000 ELSE 0 END + q.id AS key, q.self_fresh OR (a.id IS NOT NULL AND ${freshOf("a")}) AS fresh, q.self_fresh, a.id IS NOT NULL AND ${freshOf("a")} AS answer_fresh, q.id, q.kind, q.title, q.summary, q.detail, q.ask_to, q.open_questions, q.from_owner, q.from_owner AS who, q.created_at, q.category, CASE WHEN q.answer_id IS NOT NULL THEN 'answered' WHEN q.closed THEN 'closed' ELSE 'open' END AS status,
      q.answer_id, a.from_owner AS answered_by, a.title AS answer_title, coalesce(json_array_length(a.decisions), 0) AS answer_decisions
    FROM (SELECT h.*, ${UNREAD} AS self_fresh, ${ANSWER} AS answer_id, ${CLOSED} AS closed FROM handoffs h WHERE h.project_id = ?2 AND ${ASKS} AND NOT ${QUARANTINED}) q
    LEFT JOIN handoffs a ON a.id = q.answer_id WHERE ${has("q.title", "q.from_owner", "q.detail", "q.open_questions", "a.title")}`,
  activity: `SELECT * FROM (
      SELECT ${cursor("e.ts", "e.id", 0)} AS key, 0 AS fresh, e.ts AS at, e.actor, e.actor AS who, e.action, e.target, e.card_id, CASE WHEN h.id IS NULL THEN NULL WHEN ${QUARANTINED} THEN '${HELD}' ELSE h.title END AS card_title, 'event' AS status, NULL AS category
      FROM project_events e LEFT JOIN handoffs h ON h.id = e.card_id WHERE e.project_id = ?2
      UNION ALL
      SELECT ${cursor("h.created_at", "h.id", 1)}, ${UNREAD}, h.created_at, h.from_owner, h.from_owner, 'sent', NULL, h.id, CASE WHEN ${QUARANTINED} THEN '${HELD}' ELSE h.title END, 'sent', NULL FROM handoffs h WHERE h.project_id = ?2
    ) WHERE ${has("actor", "target", "card_title")}`,
};

// status "new": yang belum saya buka. category: nama kategori, atau "-" untuk yang belum punya.
export async function projectArchive(env, me, id, { tab = "documents", q = "", who = "", status = "", category = "", before = null } = {}) {
  if (!Object.hasOwn(ARCHIVE, tab)) throw new HttpError(400, "Bagian arsip tidak dikenal.");
  const text = (v) => (typeof v === "string" ? oneLine(v).slice(0, 200) : "");
  const at = Number(before);
  const from = before != null && Number.isSafeInteger(at) && at > 0 ? at : null;
  const pid = Number(id) || 0;
  const [{ results: rows }, people] = await Promise.all([
    env.DB.prepare(
      `SELECT * FROM (${ARCHIVE[tab]}) WHERE (?4 = '' OR who = ?4) AND (?5 = '' OR status = ?5 OR (?5 = 'new' AND fresh = 1)) AND (?6 = '' OR (?6 = '-' AND category IS NULL) OR category = ?6 COLLATE NOCASE)
         AND (?7 IS NULL OR key < ?7) ORDER BY key DESC LIMIT ?8`
    )
      .bind(me, pid, text(q), text(who), text(status), text(category), from, PAGE + 1)
      .all(),
    // Termasuk mantan anggota, karena kirimannya tetap ada.
    env.DB.prepare("SELECT from_owner AS name FROM handoffs WHERE project_id = ?1 UNION SELECT name FROM project_members WHERE project_id = ?1 ORDER BY 1").bind(pid).all(),
    getProject(env, me, id), // jalan bersamaan dengan pencariannya
  ]);
  const items = rows.slice(0, PAGE).map(({ who: _, rep_id, rep_from, rep_at, ...r }) => (tab === "decisions" ? { ...r, replaced_by: rep_id ? { card_id: rep_id, from_owner: rep_from, created_at: rep_at } : null } : r));
  return { items, people: people.results.map((p) => p.name), next: rows.length > PAGE ? items[PAGE - 1].key : null };
}

// Siapa saja yang sudah membuka, termasuk mantan anggota: ini catatan audit.
// Siapa yang menandai pertanyaan selesai tanpa jawaban.
export const closedBy = (env, me, id) =>
  env.DB.prepare(
    `SELECT e.actor, e.ts, e.action FROM project_events e JOIN project_members m ON m.project_id = e.project_id AND m.name = ?1
     WHERE e.card_id = ?2 AND e.action IN ('question_closed', 'question_reopened') ORDER BY e.id DESC LIMIT 1`
  )
    .bind(me, id)
    .first()
    .then((e) => (e?.action === "question_closed" ? e : null));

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
  categorized: (e) => `${e.actor} mengatur kategori ${e.target} kiriman`,
  question_closed: (e) => `${e.actor} menandai pertanyaan #${e.card_id} terjawab`,
  question_reopened: (e) => `${e.actor} membuka lagi pertanyaan #${e.card_id}`,
};

function exportCard(h, readers, replaced) {
  const kind = h.kind === "question" ? "pertanyaan" : h.kind === "answer" ? "jawaban" : "kartu";
  const out = [`### #${h.id} ${h.quarantined ? HELD : oneLine(h.title)}`, `${h.created_at}, ${kind} dari ${h.from_owner}${h.reply_to ? `, menjawab #${h.reply_to}` : ""}${h.category && !h.quarantined ? `, kategori ${oneLine(h.category)}` : ""}`];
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
