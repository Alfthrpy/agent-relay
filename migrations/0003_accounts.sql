-- Akun sendiri dan koneksi yang harus diterima.
-- Siapa saja bisa mendaftar nama lewat POST /signup, tapi tidak bisa membaca atau mengirim apa pun
-- sampai ada koneksi yang diterima kedua pihak. Data lama (token, undangan, kartu uji) dihapus.

DROP TABLE IF EXISTS invites;
DROP TABLE IF EXISTS tokens;
DROP TABLE IF EXISTS search_idx;
DROP TABLE IF EXISTS context;
DROP TABLE IF EXISTS reads;
DROP TABLE IF EXISTS handoffs;

CREATE TABLE users (
  name TEXT PRIMARY KEY,                -- nama unik, huruf kecil, mis. "budi"
  token_hash TEXT NOT NULL UNIQUE,      -- SHA-256 hex dari token; token aslinya tidak pernah disimpan
  ip_hash TEXT,                         -- hash IP pendaftar, hanya untuk membatasi pendaftaran massal
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);
CREATE INDEX idx_users_ip ON users(ip_hash, created_at);

CREATE TABLE links (
  a TEXT NOT NULL,                      -- nama yang urutannya lebih kecil
  b TEXT NOT NULL,                      -- nama yang urutannya lebih besar
  requested_by TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending', -- pending | accepted
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  accepted_at TEXT,
  PRIMARY KEY (a, b)
);
CREATE INDEX idx_links_b ON links(b);

CREATE TABLE handoffs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project TEXT,                          -- label opsional, mis. nama repo
  kind TEXT NOT NULL DEFAULT 'handoff',  -- handoff | question | answer
  from_owner TEXT NOT NULL,
  to_owner TEXT,                         -- NULL = untuk semua koneksi pengirim
  reply_to INTEGER,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  decisions TEXT,
  open_questions TEXT,
  next_steps TEXT,
  files TEXT,
  refs TEXT,
  detail TEXT,
  tags TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);
CREATE INDEX idx_handoffs_from ON handoffs(from_owner, id);
CREATE INDEX idx_handoffs_to ON handoffs(to_owner, id);

CREATE TABLE reads (
  handoff_id INTEGER NOT NULL,
  reader TEXT NOT NULL,
  read_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  PRIMARY KEY (handoff_id, reader)
);

-- Fakta tetap: tiap orang menulis miliknya sendiri, koneksinya ikut bisa membaca.
CREATE TABLE context (
  owner TEXT NOT NULL,
  project TEXT NOT NULL,
  key TEXT NOT NULL,
  version INTEGER NOT NULL,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  PRIMARY KEY (owner, project, key)
);

CREATE VIRTUAL TABLE search_idx USING fts5(
  body,
  owner UNINDEXED,      -- penulis
  to_owner UNINDEXED,   -- tujuan kartu; kosong = semua koneksi
  project UNINDEXED,
  ref_kind UNINDEXED,   -- handoff | context
  ref_id UNINDEXED      -- id kartu, atau "project/key" untuk context
);
