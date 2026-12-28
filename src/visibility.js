// Satu aturan "siapa boleh melihat kartu apa" untuk inbox, buka kartu, percakapan, arsip, dan pencarian.
// Potongan SQL: h = handoffs, ?1 = pembaca.

// Kartu untuk semua koneksi hanya terlihat oleh yang sudah terhubung saat kartu dikirim.
// Kartu project juga punya to_owner kosong, jadi project_id wajib diperiksa di sini.
export const DIRECT = `EXISTS (SELECT 1 FROM links l WHERE l.status = 'accepted'
  AND ((l.a = ?1 AND l.b = h.from_owner) OR (l.b = ?1 AND l.a = h.from_owner))
  AND (h.to_owner = ?1 OR (h.to_owner IS NULL AND h.project_id IS NULL AND h.created_at >= l.accepted_at)))`;
// Anggota project melihat semua kartu project, termasuk yang lama, walau tidak saling terhubung.
export const IN_GROUP = "EXISTS (SELECT 1 FROM project_members gm WHERE gm.project_id = h.project_id AND gm.name = ?1)";
export const RECEIVED = `(${DIRECT} OR ${IN_GROUP})`;
export const VISIBLE = `(h.from_owner = ?1 OR ${RECEIVED})`;

const quarantined = (h) => `(${h}.flags IS NOT NULL AND ${h}.from_owner <> ?1 AND NOT EXISTS (SELECT 1 FROM releases x WHERE x.handoff_id = ${h}.id AND x.reader = ?1))`;
export const QUARANTINED = quarantined("h");

// Kartu project dari sebelum saya bergabung tidak dihitung baru, supaya inbox tidak dibanjiri isi lama.
export const UNREAD = `(NOT EXISTS (SELECT 1 FROM reads ur WHERE ur.handoff_id = h.id AND ur.reader = ?1)
  AND (h.project_id IS NULL OR EXISTS (SELECT 1 FROM project_members um WHERE um.project_id = h.project_id AND um.name = ?1 AND um.joined_at <= h.created_at)))`;

// Dilihat di percakapan web, tanpa dibuka. Hanya untuk centang; audit tetap memakai reads.
export const seenBy = (name) => `EXISTS (SELECT 1 FROM seen sn WHERE sn.name = ${name} AND sn.chat = 'p:' || h.project_id AND sn.last_id >= h.id)`;
// Semua anggota project selain pengirim sudah membuka atau melihat.
const OTHERS = "FROM project_members om WHERE om.project_id = h.project_id AND om.name <> h.from_owner";
const OPENED = `(EXISTS (SELECT 1 FROM reads orr WHERE orr.handoff_id = h.id AND orr.reader = om.name) OR ${seenBy("om.name")})`;
export const READ_COUNT = `(SELECT count(*) ${OTHERS} AND ${OPENED})`;
export const ALL_READ = `(EXISTS (SELECT 1 ${OTHERS}) AND NOT EXISTS (SELECT 1 ${OTHERS} AND NOT ${OPENED}))`;

// Jawaban terbaru dari orang lain di project yang sama. Jawaban yang dikarantina belum dihitung.
export const ANSWER = `(SELECT max(an.id) FROM handoffs an WHERE an.reply_to = h.id AND an.project_id = h.project_id AND an.from_owner <> h.from_owner AND NOT ${quarantined("an")})`;
export const CLOSED = "EXISTS (SELECT 1 FROM project_events qe WHERE qe.project_id = h.project_id AND qe.card_id = h.id AND qe.action = 'question_closed')";
export const OPEN_QUESTION = `(h.kind = 'question' AND NOT ${QUARANTINED} AND NOT ${CLOSED} AND ${ANSWER} IS NULL)`;
