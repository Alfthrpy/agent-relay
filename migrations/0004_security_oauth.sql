-- v1.0: OAuth, halaman web, undangan, karantina, sumber fakta, riwayat context.
-- Hanya menambah: akun, koneksi, kartu dan context lama tetap ada.

-- epoch diganti saat token dirotasi; sesi web dan izin OAuth dengan epoch lama langsung mati.
ALTER TABLE users ADD COLUMN epoch TEXT NOT NULL DEFAULT '';
UPDATE users SET epoch = lower(hex(randomblob(16)));
ALTER TABLE users ADD COLUMN webhook TEXT;

-- Nama akun yang dihapus tidak bisa dipakai lagi, supaya orang lain tidak bisa menyamar.
CREATE TABLE retired_names (
  name TEXT PRIMARY KEY,
  retired_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);

CREATE TABLE invites (
  code_hash TEXT PRIMARY KEY,
  created_by TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  used_by TEXT,
  used_at TEXT
);
CREATE INDEX idx_invites_by ON invites(created_by, expires_at);

CREATE TABLE web_sessions (
  id_hash TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  epoch TEXT NOT NULL,
  expires_at TEXT NOT NULL
);
CREATE INDEX idx_web_sessions_name ON web_sessions(name);

CREATE TABLE login_codes (
  code_hash TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  epoch TEXT NOT NULL,
  expires_at TEXT NOT NULL
);

ALTER TABLE handoffs ADD COLUMN facts TEXT;        -- [{claim, source}]
ALTER TABLE handoffs ADD COLUMN assumptions TEXT;  -- [string]
ALTER TABLE handoffs ADD COLUMN via TEXT;          -- cli | oauth | web
ALTER TABLE handoffs ADD COLUMN flags TEXT;        -- alasan karantina, null = bersih

-- Kartu berkarantina yang sudah diloloskan penerimanya lewat halaman web.
CREATE TABLE releases (
  handoff_id INTEGER NOT NULL,
  reader TEXT NOT NULL,
  released_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  PRIMARY KEY (handoff_id, reader)
);

ALTER TABLE context ADD COLUMN source TEXT;
CREATE TABLE context_history (
  owner TEXT NOT NULL,
  project TEXT NOT NULL,
  key TEXT NOT NULL,
  version INTEGER NOT NULL,
  value TEXT NOT NULL,
  source TEXT,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (owner, project, key, version)
);
INSERT INTO context_history (owner, project, key, version, value, source, updated_at)
  SELECT owner, project, key, version, value, source, updated_at FROM context;

CREATE INDEX idx_audit_ts ON audit(ts);
