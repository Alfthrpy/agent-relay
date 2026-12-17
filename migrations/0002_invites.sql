-- Undangan sekali pakai: admin membuat kode, penerima menukarnya jadi token lewat POST /join.
-- Dengan ini teman tidak perlu akses Cloudflare atau wrangler.

ALTER TABLE tokens ADD COLUMN admin INTEGER NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS invites (
  code_hash TEXT PRIMARY KEY,           -- SHA-256 hex dari kode undangan
  name TEXT NOT NULL,                   -- nama pemilik token yang akan dibuat
  projects TEXT NOT NULL DEFAULT '*',   -- akses token: "*" atau daftar project
  project TEXT,                         -- project utama, dipakai untuk contoh aturan AGENTS.md
  admin INTEGER NOT NULL DEFAULT 0,
  created_by TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  expires_at TEXT NOT NULL,
  used_at TEXT
);
