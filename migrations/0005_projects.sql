-- Grup project: percakapan bersama per project, bisa diarsipkan dan diaudit.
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

-- Riwayat grup, hanya ditambah. Kiriman ada di handoffs, waktu dibuka ada di reads.
CREATE TABLE project_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id INTEGER NOT NULL,
  actor TEXT NOT NULL,
  action TEXT NOT NULL,                 -- created | member_added | member_removed | member_left | owner_changed | archived | reopened
  target TEXT,
  ts TEXT NOT NULL
);
CREATE INDEX idx_project_events ON project_events(project_id, id);

ALTER TABLE handoffs ADD COLUMN project_id INTEGER;  -- null = kartu biasa; terisi = kartu grup, to_owner selalu null
CREATE INDEX idx_handoffs_group ON handoffs(project_id, id);
