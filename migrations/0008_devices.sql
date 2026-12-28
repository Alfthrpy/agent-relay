-- Login terminal lewat browser: tiap komputer punya kunci sendiri yang bisa dicabut sendiri.
CREATE TABLE devices (
  id INTEGER PRIMARY KEY,
  token_hash TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  epoch TEXT NOT NULL,      -- ikut mati saat kunci akun diganti
  label TEXT NOT NULL,      -- nama komputer
  created_at TEXT NOT NULL
);
CREATE INDEX idx_devices_name ON devices(name);

-- Kode sekali pakai dari halaman izin ke terminal. Hanya bisa ditukar oleh terminal yang memulainya (PKCE).
CREATE TABLE device_codes (
  code_hash TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  epoch TEXT NOT NULL,
  challenge TEXT NOT NULL,
  label TEXT NOT NULL,
  expires_at TEXT NOT NULL
);
