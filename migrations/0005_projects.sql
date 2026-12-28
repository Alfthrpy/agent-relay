-- Project: ruang kerja bersama. Pertanyaan, keputusan, dan dokumennya bisa dilihat dan diaudit semua anggota.
-- Hanya menambah: akun, koneksi, dan kartu lama tetap ada.

CREATE TABLE projects (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL,                   -- dibuat dari judul, dipakai agent sebagai nama project
  title TEXT NOT NULL,
  created_at TEXT NOT NULL,
  archived_at TEXT                      -- terisi = hanya bisa dibaca
);

CREATE TABLE project_members (
  project_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  slug TEXT NOT NULL,                   -- salinan projects.slug, supaya database menolak slug kembar per orang
  role TEXT NOT NULL DEFAULT 'member',  -- owner | member
  joined_at TEXT NOT NULL,
  PRIMARY KEY (project_id, name),
  UNIQUE (name, slug)
);

-- Riwayat project, hanya ditambah. Kiriman ada di handoffs, waktu dibuka ada di reads.
CREATE TABLE project_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id INTEGER NOT NULL,
  actor TEXT NOT NULL,
  action TEXT NOT NULL,                 -- created | member_added | member_removed | member_left | owner_changed | archived | reopened | question_closed
  target TEXT,
  card_id INTEGER,                      -- pertanyaan yang ditandai selesai
  ts TEXT NOT NULL
);
CREATE INDEX idx_project_events ON project_events(project_id, id);

ALTER TABLE handoffs ADD COLUMN project_id INTEGER;  -- null = kartu biasa; terisi = kartu project, to_owner selalu null
CREATE INDEX idx_handoffs_group ON handoffs(project_id, id);
CREATE INDEX idx_handoffs_reply ON handoffs(reply_to);

-- Keputusan lama tidak dihapus, hanya ditandai digantikan. Satu keputusan digantikan paling banyak sekali;
-- perubahan berikutnya menggantikan penggantinya.
CREATE TABLE decision_replacements (
  card_id INTEGER NOT NULL,             -- kartu berisi keputusan lama
  idx INTEGER NOT NULL,                 -- urutan di handoffs.decisions, mulai 0
  by_card INTEGER NOT NULL,             -- kartu berisi keputusan baru
  PRIMARY KEY (card_id, idx)
);
CREATE INDEX idx_decision_replacements_by ON decision_replacements(by_card);
