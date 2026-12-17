-- Skema awal agent-relay

CREATE TABLE IF NOT EXISTS tokens (
  token_hash TEXT PRIMARY KEY,          -- SHA-256 hex dari token, token aslinya tidak pernah disimpan
  owner TEXT NOT NULL,                  -- nama pemilik, misalnya "alfathir"
  projects TEXT NOT NULL DEFAULT '*',   -- "*" atau daftar project dipisah koma
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  revoked_at TEXT
);

CREATE TABLE IF NOT EXISTS handoffs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'handoff',  -- handoff | question | answer
  from_owner TEXT NOT NULL,
  to_owner TEXT,                         -- NULL = untuk semua anggota project
  reply_to INTEGER,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  decisions TEXT,                        -- JSON array string
  open_questions TEXT,
  next_steps TEXT,
  files TEXT,                            -- JSON array {path, note}
  refs TEXT,                             -- JSON object {branch, commit, pr}
  detail TEXT,
  tags TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_handoffs_project_id ON handoffs(project, id);

CREATE TABLE IF NOT EXISTS reads (
  handoff_id INTEGER NOT NULL,
  reader TEXT NOT NULL,
  read_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  PRIMARY KEY (handoff_id, reader)
);

CREATE TABLE IF NOT EXISTS context (
  project TEXT NOT NULL,
  key TEXT NOT NULL,
  version INTEGER NOT NULL,
  value TEXT NOT NULL,
  updated_by TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  PRIMARY KEY (project, key)
);

CREATE TABLE IF NOT EXISTS audit (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ts TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  owner TEXT,
  method TEXT NOT NULL,
  tool TEXT,
  project TEXT,
  ok INTEGER NOT NULL,
  bytes_out INTEGER
);

CREATE VIRTUAL TABLE IF NOT EXISTS search_idx USING fts5(
  body,
  project UNINDEXED,
  ref_kind UNINDEXED,   -- handoff | context
  ref_id UNINDEXED      -- id handoff atau key context
);
