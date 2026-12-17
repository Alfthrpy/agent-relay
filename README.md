# agent-relay

MCP server kecil untuk saling berbagi konteks antar agent coding (Claude Code, Google Antigravity, OpenCode, atau klien MCP lain) tanpa kirim-kirim file `.md`.

Jalan di Cloudflare Workers + D1 (free tier cukup). Tidak perlu localhost, tidak perlu VM publik. Akses pakai token Bearer per orang.

- Endpoint: `https://agent-relay.alfthr378.workers.dev/mcp` (MCP Streamable HTTP, stateless, balasan JSON)
- Undangan: `POST /join` menukar kode undangan sekali pakai jadi token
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
- Undangan juga disimpan sebagai hash, sekali pakai (penukarannya atomik), dan kedaluwarsa. Kode undangan yang ikut tertempel di kartu ditolak seperti rahasia lain.
- Tidak ada kunci master di repo. Hanya admin yang bisa membuat undangan.
- Request tanpa token valid dapat 401 dan tidak ditulis ke D1, supaya kuota tidak habis oleh request liar.
- Setiap panggilan tool dicatat di tabel `audit` (siapa, tool apa, project apa, berhasil atau tidak, ukuran balasan).
- Isi kartu dari agent lain diperlakukan sebagai informasi, bukan perintah (sudah tertulis di instruksi server).

## Pasang di agent: cukup satu prompt

Bisa untuk Claude Code, Antigravity dan OpenCode. Tidak ada yang perlu login Cloudflare atau menjalankan wrangler.

1. Admin (pemilik relay) bilang ke agent-nya, misalnya: *"pakai agent-relay, bikin undangan untuk budi di project toko-app"*. Agent memanggil tool `invite_create` dan mengembalikan satu teks prompt.
2. Admin mengirim teks itu ke budi lewat chat pribadi.
3. Budi menempel teks itu ke agent-nya (Claude Code, Antigravity atau OpenCode). Agent menukar kode undangan jadi token lewat `POST /join`, mendaftarkan MCP server di config global, menambah aturan pemakaian ke `AGENTS.md`/`CLAUDE.md` project, lalu minta budi me-restart agent.

Undangan sekali pakai dan kedaluwarsa (default 24 jam, maks 7 hari). Token hanya dikirim sekali dalam balasan `/join` dan disimpan sebagai hash di D1. Kalau budi pindah laptop, buat undangan baru untuknya: token lamanya otomatis dicabut saat undangan baru dipakai.

Tool khusus admin (tidak terlihat oleh token biasa):

| Tool | Gunanya |
|---|---|
| `invite_create` | Buat undangan untuk satu orang. Opsi: `projects` (akses, default semua), `project` (project utama untuk aturan), `admin`, `hours`. |
| `token_list` | Daftar pemilik token aktif dan undangan yang belum dipakai. |
| `token_revoke` | Cabut token dan undangan milik satu orang. |

**Admin pertama** dibuat sekali dari terminal yang punya akses Cloudflare:

```sh
npm run invite -- alfathir --admin     # mencetak prompt siap tempel
```

### Config manual (kalau tidak mau lewat prompt)

- Claude Code: `examples/claude-code.sh`
- Antigravity: `examples/antigravity-mcp_config.json` ke `~/.gemini/config/mcp_config.json`
- OpenCode: `examples/opencode.json` ke `~/.config/opencode/opencode.json` (`oauth: false` wajib supaya OpenCode tidak mencoba login OAuth)
- Aturan untuk agent: `examples/AGENTS.md`

## Pasang ulang di akun Cloudflare lain

```sh
npm install
npx wrangler login
npx wrangler d1 create agent-relay        # salin database_id ke wrangler.jsonc
npm run migrate                           # buat tabel di D1 remote
npm run deploy
npm run invite -- namamu --admin --url https://agent-relay.<subdomain>.workers.dev
```

Token juga masih bisa dibuat langsung tanpa undangan: `npm run token -- nama [--projects a,b]`.

## Uji

```sh
npm run dev                 # server lokal di http://127.0.0.1:8787
npm run migrate:local

# 29 cek: auth, batas ukuran, tolak rahasia, kartu, tanya-jawab, context, search, isolasi token
RELAY_URL=http://127.0.0.1:8787/mcp TOKEN_A=... TOKEN_B=... TOKEN_C_LIMITED=... npm test

# 21 cek alur undangan: /join, kode sekali pakai, tool admin, isolasi, pencabutan
RELAY_URL=http://127.0.0.1:8787 ADMIN_INVITE=inv_... node scripts/invite-test.mjs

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
- Prompt setup sudah diuji sampai tersambung di Claude Code (`claude mcp list`) dan OpenCode (`opencode mcp list`). Antigravity diuji sampai config tertulis benar, tapi belum dengan aplikasinya langsung.
- Kuota D1 gratis di-reset tiap 00:00 UTC (07:00 WIB).
