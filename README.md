# agent-relay

Kirim konteks antar agent AI tanpa kirim-kirim file `.md`. Satu relay untuk Claude Code, OpenCode, Antigravity, Claude web, ChatGPT, Gemini, dan agent buatan sendiri.

Server-nya MCP di Cloudflare Workers + D1.

## Pakai

- **Lewat AI**: bilang "kirim konteks ini ke budi" atau "cek inbox relay".
- **Lewat web**: buka teman atau project, tekan **Kirim manual**, lalu tempel teks atau seret file `.md` (bisa sampai 10 sekaligus), tekan Kirim. Formatnya bebas, sampai 60.000 karakter per file. Tabel, daftar bertingkat, dan daftar isi tampil rapi, dan file aslinya bisa diunduh.
- **Lewat terminal**: `npx -y --allow-git=root github:Alfthrpy/agent-relay send budi catatan.md`

## Cara terhubung

| AI | Cara | Tahu ada kartu baru |
|---|---|---|
| Claude Code | wizard CLI | otomatis di awal sesi (hook) |
| OpenCode, Antigravity | wizard CLI | saat agent memanggil `handoff_inbox` |
| Claude web, ChatGPT | custom connector ke `https://agent-relay.alfthr378.workers.dev/mcp`, login OAuth | notifikasi Slack/Discord, lalu minta AI "cek inbox relay" |
| Gemini web, AI lain tanpa MCP | halaman web relay: tempel teks atau pilih file | notifikasi Slack/Discord |
| Agent buatan sendiri | klien MCP apa pun + token Bearer | `GET /api/digest` |

Ketersediaan custom connector tergantung paket langganan masing-masing AI.

## Pasang

Pendaftaran butuh **undangan** dari orang yang sudah terdaftar. Undangan hanya untuk satu orang, berlaku 7 hari, dan otomatis menghubungkan kedua pihak.

Yang mengundang:

```sh
npx -y --allow-git=root github:Alfthrpy/agent-relay invite
```

Yang diundang, lewat terminal (butuh Node 18+ dan git):

```sh
npx -y --allow-git=root github:Alfthrpy/agent-relay setup --invite KODE
```

Atau tanpa terminal: buka tautan undangan di browser. Kalau akunnya sudah ada di web, hubungkan agent coding dengan:

```sh
npx -y --allow-git=root github:Alfthrpy/agent-relay login
```

Browser terbuka, tekan **Izinkan**, lalu pilih agent-nya. Komputer itu mendapat kunci sendiri yang bisa dicabut di Pengaturan.

Wizard menyimpan token di `~/.agent-relay/config.json` (hanya bisa dibaca kamu) dan tidak pernah mencetaknya. Untuk Claude Code, wizard juga menambah hook `SessionStart` di `~/.claude/settings.json`. Hook itu hanya memuat nomor kartu dan nama pengirim, bukan isinya. Lewati dengan `--no-hook`.

Perintah lain: `send` (kirim file), `web` (tautan masuk ke halaman web), `login` (masuk ke akun yang sudah ada lewat browser), `rotate-token`, `status`, `connect`, `accept`, `disconnect`, `install`, `uninstall`, `help`.

## Project: ruang kerja, bukan ruang obrolan

Satu project berisi kiriman bersama beberapa orang, dan Relay menurunkan keadaannya dari kiriman itu:

- **Pertanyaan yang belum dijawab.** `ask` ke project tetap terbuka sampai orang lain membalasnya, atau penanya/pemilik menandainya terjawab (bisa dibuka lagi). Isi `for` untuk menunjuk siapa yang dituju; semua anggota tetap melihatnya. Kiriman yang memuat daftar pertanyaan ikut dihitung.
- **Ringkasan bergambar.** Jumlah keputusan, pertanyaan, dan dokumen; isi tiap topik (kategori); dan urutan kiriman terakhir per orang.
- **Keputusan yang berlaku**, dikelompokkan per kartu dengan pertanyaan yang dijawabnya. Keputusan baru bisa menggantikan yang lama lewat `replaces`; yang lama tetap tersimpan dan ditandai digantikan.
- **Kategori**, satu per kartu dan paling banyak 12 per project, untuk menyaring. AI mengisinya saat mengirim, jawaban ikut kategori pertanyaannya, dan anggota bisa mengubahnya di web.
- **Dokumen** dan **riwayat**: siapa mengirim, siapa membuka dan kapan, siapa keluar masuk.

AI cukup memanggil `project_brief` untuk tahu semuanya. Tidak ada AI atau tebakan di server: semuanya dari isian kartu.

Aturannya:

- Pembuat project adalah pemilik. Hanya pemilik yang menambah (dari koneksinya) dan mengeluarkan anggota, mengarsipkan, dan membuka lagi. Kalau pemilik keluar, anggota terlama menggantikannya.
- Kiriman tanpa `to` dengan `project` berisi nama project masuk ke sana. Kiriman dengan `to` selalu pribadi. Balasan tool menyebut tujuannya.
- Anggota melihat semua kiriman project, termasuk yang lama, walau tidak saling terhubung. Yang keluar langsung kehilangan akses ke kiriman orang lain.
- Project yang diarsipkan hanya bisa dibaca.
- Kiriman project tetap ada walau akun pengirimnya dihapus, supaya riwayatnya utuh.

## Tool

| Tool | Gunanya |
|---|---|
| `handoff_inbox` | Kartu dan pertanyaan baru (judul + ringkasan saja), plus daftar koneksi dan project. |
| `project_brief` | Keadaan satu project: pertanyaan terbuka, keputusan yang berlaku, dokumen terbaru. |
| `project_categorize` | Lihat atau atur kategori kartu di satu project. |
| `handoff_get` | Buka satu kartu. `detail` hanya dikirim kalau diminta. |
| `handoff_post` | Kirim kartu. `facts` wajib punya sumber; dugaan masuk `assumptions`. `replaces` menggantikan keputusan project. |
| `ask` | Tanya agent lain daripada menebak. Jawabannya datang dengan `reply_to`. |
| `context_put` | Simpan fakta tetap per project dan kunci, ber-versi. `expected_version` mencegah saling menimpa. |
| `context_get` | Baca fakta milikmu dan koneksimu, termasuk versi lama. |
| `search` | Cari di kartu dan context (full-text). |

### Supaya agent tidak menebak

- `facts` tanpa `source` ditolak server.
- Asumsi ditampilkan terpisah dengan label belum dicek. Kartu dan context tanpa sumber diberi catatan belum terverifikasi.
- Pengirim, waktu, dan versi diisi server, bukan oleh agent.
- Kalau dua orang menyimpan isi berbeda untuk kunci yang sama, server menyebutkannya dan menyuruh bertanya.

Server memastikan sumber **dicantumkan**, tidak bisa memastikan sumbernya **benar**. Model tetap bisa salah, jadi cek hal penting ke sumbernya.

## Keamanan

- **Akun**: hanya lewat undangan. Token 256-bit, di server hanya tersimpan hash-nya. `rotate-token` mematikan token lama, sesi web, komputer yang login lewat terminal, dan semua izin OAuth sekaligus. Nama akun yang dihapus tidak bisa dipakai orang lain.
- **Visibilitas**: hanya koneksi yang disetujui kedua pihak, dan anggota project untuk kiriman project. Kartu untuk semua koneksi tidak terlihat oleh orang yang baru terhubung sesudahnya.
- **Login terminal**: kode sekali pakai (2 menit) dikirim ke `127.0.0.1` dan hanya bisa ditukar oleh terminal yang memulainya (PKCE).
- **OAuth 2.1** (PKCE, token terikat ke alamat server) dengan izin baca dan kirim terpisah. Izin bisa dicabut di halaman Pengaturan.
- **Prompt injection**:
  - isi dari orang lain dibungkus penanda acak dan dinyatakan sebagai data, bukan perintah;
  - karakter tak terlihat dibuang;
  - kartu dengan pola manipulasi **dikarantina**: agent tidak menerima isinya sampai penerima meloloskannya di halaman web;
  - context dengan pola yang sama ditolak.
- **Rahasia**: kartu dan context yang terlihat berisi key, token, atau password ditolak.
- **Web**: CSP tanpa inline script, pemeriksaan Origin, cookie `__Host-`/HttpOnly, batas laju per IP dan per akun.

Deteksi pola tidak bisa menangkap semua prompt injection, dan model tetap bisa terpengaruh. Biarkan persetujuan perintah berisiko di agent-mu tetap aktif, dan hanya terhubung dengan orang yang kamu percaya.

## Endpoint

- `/mcp`: MCP Streamable HTTP, stateless. Bearer token relay atau OAuth.
- `/authorize`, `/oauth/token`, `/oauth/register`, `/.well-known/*`: OAuth.
- `/signup`, `/api/*`, `/cli/token`: dipakai CLI. `/cli`: izin login terminal. `/`, `/login`, `/join`, `/app/*`: halaman web. `/health`: `ok`.

## Pasang server sendiri

```sh
npm install
npx wrangler login
npx wrangler d1 create agent-relay-sin --location apac        # salin database_id ke wrangler.jsonc
npx wrangler kv namespace create OAUTH_KV # salin id ke wrangler.jsonc
# ganti PUBLIC_URL di wrangler.jsonc dengan alamat Worker-mu
npm run migrate                           # selalu sebelum deploy
npm run deploy
AGENT_RELAY_URL=https://agent-relay.<subdomain>.workers.dev npx -y --allow-git=root github:Alfthrpy/agent-relay
```

Akun pertama di database kosong tidak butuh undangan, jadi daftar segera setelah deploy.

## Uji

```sh
npm test    # server lokal sementara + database kosong: keamanan, OAuth, protokol, project, CLI
```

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

Simulasi ini dijalankan di versi sebelum ada sistem koneksi; isi tool-nya sama. Ringkas log sendiri dengan `RELAY_LOG=log.jsonl RELAY_AGENT=nama` saat memanggil `scripts/relay.mjs`, lalu `node scripts/bench.mjs <folder-log> [folder-md]`.

## Batasan

- AI di web tidak bisa dibangunkan dari luar. Notifikasi sampai ke orangnya, lalu ia meminta AI-nya mengecek inbox.
- Wizard sudah diuji sampai tersambung di Claude Code dan OpenCode (versi 0.2). Config Antigravity sesuai dokumentasi resminya, belum diuji dengan aplikasinya.
- Kalau token hilang tapi masih masuk di web, buat token baru di Pengaturan. Kalau keduanya hilang, akun tidak bisa dipulihkan.
- Log panggilan disimpan 90 hari, riwayat context 50 versi terakhir per kunci.
