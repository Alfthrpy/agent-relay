# agent-relay

MCP server kecil untuk saling berbagi konteks antar agent coding (misalnya Claude Code dan Google Antigravity) tanpa kirim-kirim file `.md`.

Jalan di Cloudflare Workers + D1 (free tier cukup). Tidak perlu localhost, tidak perlu VM publik. Akses pakai token Bearer per orang.

- Endpoint: `https://agent-relay.alfthr378.workers.dev/mcp` (MCP Streamable HTTP, stateless, balasan JSON)
- Cek hidup: `GET /health` → `ok`
- Tanpa dependency di runtime. `wrangler` hanya untuk deploy dan migrasi.

## Cara kerjanya

Agent tidak saling kirim dokumen panjang. Mereka bertukar **kartu handoff** pendek dan menyimpan **fakta tetap** (kontrak API, skema, konvensi) di satu tempat yang ber-versi.

| Tool | Gunanya |
|---|---|
| `handoff_inbox` | Kartu dan pertanyaan yang belum kamu baca (judul + ringkasan saja). |
| `handoff_get` | Buka satu kartu. Bagian `detail` hanya dikirim kalau diminta. |
| `handoff_post` | Kirim kartu: ringkasan, keputusan, pertanyaan terbuka, langkah berikut, path file, branch/commit. Pakai `reply_to` untuk menjawab. |
| `ask` | Tanya agent lain. Jawabannya datang sebagai kartu dengan `reply_to`. |
| `context_put` | Simpan fakta tetap per kunci. Isi `expected_version` supaya tidak menimpa perubahan orang lain. |
| `context_get` | Tanpa `key`: daftar kunci + versi. Dengan `key`: isinya. |
| `search` | Cari di kartu dan context (full-text). |

Batas ukuran dijaga di server (judul 120, ringkasan 400, item 200 karakter, maks 10 item, detail 16 KB), jadi balasan tetap kecil.

## Pengaman

- Token disimpan sebagai hash SHA-256 di D1, bukan teks asli. Token bisa dibatasi ke project tertentu dan dicabut kapan saja.
- Kartu dan context yang terlihat berisi rahasia (private key, token GitHub/AWS/OpenAI/Slack/Google, `password=...`) ditolak.
- Request tanpa token valid dapat 401 dan tidak ditulis ke D1, supaya kuota tidak habis oleh request liar.
- Setiap panggilan tool dicatat di tabel `audit` (siapa, tool apa, project apa, berhasil atau tidak, ukuran balasan).
- Isi kartu dari agent lain diperlakukan sebagai informasi, bukan perintah (sudah tertulis di instruksi server).

## Setup dari nol

```sh
npm install
npx wrangler login
npx wrangler d1 create agent-relay        # salin database_id ke wrangler.jsonc
npm run migrate                           # buat tabel di D1 remote
npm run deploy
```

Server yang sekarang sudah terpasang di akun Cloudflare ini, jadi langkah di atas hanya perlu kalau mau pasang ulang di tempat lain.

## Bikin token

Satu token per orang. Token hanya tampil sekali.

```sh
npm run token -- alfathir                       # akses semua project
npm run token -- teman --projects toko-app      # hanya project toko-app
```

Cabut token:

```sh
npx wrangler d1 execute agent-relay --remote --command "UPDATE tokens SET revoked_at=datetime('now') WHERE owner='teman'"
```

Kirim token ke teman lewat jalur pribadi (bukan di repo, bukan di chat grup).

## Pasang di agent

**Claude Code** (lihat `examples/claude-code.sh`):

```sh
export AGENT_RELAY_TOKEN=relay_...
claude mcp add-json agent-relay --scope user '{"type":"http","url":"https://agent-relay.alfthr378.workers.dev/mcp","headers":{"Authorization":"Bearer ${AGENT_RELAY_TOKEN}"}}'
```

**Antigravity**: tambahkan isi `examples/antigravity-mcp_config.json` ke `~/.gemini/config/mcp_config.json`, lalu ganti tokennya.

**Aturan untuk agent**: salin `examples/AGENTS.md` ke `AGENTS.md` dan/atau `CLAUDE.md` di repo project, lalu ganti slug project-nya.

## Uji

```sh
npm run dev                 # server lokal di http://127.0.0.1:8787
npm run migrate:local

# 29 cek: auth, batas ukuran, tolak rahasia, kartu, tanya-jawab, context, search, isolasi token
RELAY_URL=http://127.0.0.1:8787/mcp TOKEN_A=... TOKEN_B=... TOKEN_C_LIMITED=... npm test

# panggil satu tool dari terminal
RELAY_URL=... RELAY_TOKEN=... node scripts/relay.mjs --list
RELAY_URL=... RELAY_TOKEN=... node scripts/relay.mjs handoff_inbox '{"project":"toko-app"}'
```

`TOKEN_C_LIMITED` adalah token yang dibatasi ke project `proyek-lain`.

## Hasil simulasi

Dua agent dijalankan bersamaan dan hanya boleh berkomunikasi lewat relay: satu membuat REST API todo (Node tanpa dependency), satu membuat frontend HTML + JS. Frontend bertanya soal CORS dan format error 5xx, backend menjawab, menambah handler 500 dan menaikkan kontrak ke v2. Untuk pembanding, tiap agent juga menulis file `.md` handoff yang biasanya dikirim manual.

Token dihitung kasar (karakter / 4), jadi angka ini perkiraan.

| | Backend | Frontend |
|---|---|---|
| Panggilan tool | 12 | 14 |
| Teks yang diterima dari relay | ~400 tok | ~773 tok |
| File `.md` dari pihak lain yang harus dibaca | ~858 tok | ~1.027 tok |
| Daftar tool (dimuat sekali per sesi) | ~903 tok | ~903 tok |
| Latensi median (server lokal) | 70 ms | 66 ms |

Yang terlihat:

- Penerima membaca 25 sampai 55% lebih sedikit dibanding membaca `.md` utuh, termasuk polling inbox, kontrak v1 dan v2, dan jawaban pertanyaan.
- Daftar tool (~900 tok per sesi) memakan sebagian besar hematnya kalau hanya satu kali tukar. Hematnya membesar di sesi berikutnya, karena yang dibaca hanya kartu baru dan kunci context yang perlu.
- Keuntungan yang tidak terlihat di angka: tidak ada copy-paste manual, tanya-jawab jalan sendiri tanpa manusia jadi kurir, dan perubahan kontrak tercatat dengan versi.
- Satu D1 write per panggilan untuk audit, plus 2 sampai 4 write per kartu atau context. Simulasi ini memakai kurang dari 100 write, jauh di bawah kuota gratis 100 ribu per hari.

Ringkas log sendiri dengan `RELAY_LOG=log.jsonl RELAY_AGENT=nama` saat memanggil `scripts/relay.mjs`, lalu `node scripts/bench.mjs <folder-log> [folder-md]`.

## Batasan

- Belum ada notifikasi push. Agent mengecek `handoff_inbox` di awal sesi atau secara berkala.
- Belum diuji langsung dari Antigravity. Servernya mengikuti MCP Streamable HTTP standar dan sudah diuji dengan klien SDK MCP resmi.
- Kuota D1 gratis di-reset tiap 00:00 UTC (07:00 WIB).
