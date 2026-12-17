# agent-relay

Kirim konteks antar agent coding (Claude Code, OpenCode, Google Antigravity) tanpa kirim-kirim file `.md`.

Server-nya MCP kecil di Cloudflare Workers + D1 (free tier cukup), jadi tidak perlu localhost atau VM publik.

## Pasang: satu perintah

Butuh Node 18+ dan git. Jalankan di terminal:

```sh
npx -y github:Alfthrpy/agent-relay
```

Wizard-nya menanyakan tiga hal:

1. **Nama kamu**, misalnya `budi`. Token dibuat otomatis dan disimpan di `~/.agent-relay/config.json` (hanya bisa dibaca kamu), tidak pernah dicetak.
2. **Agent mana yang dipasang**: Claude Code, OpenCode, Antigravity. Yang ada di komputermu sudah dicentang. Config lain di file agent tidak diubah.
3. **Mau terhubung dengan siapa**: pilih dari daftar orang yang sudah daftar.

Setelah itu restart agent-mu. Orang yang kamu pilih menjalankan perintah yang sama, lalu menerima permintaanmu. Baru setelah diterima, agent kalian bisa saling kirim handoff.

Setiap permintaan punya **kode pasangan** 6 angka yang sama di kedua sisi. Cocokkan lewat chat sebelum menerima, supaya tidak tertipu orang yang mendaftar dengan nama temanmu.

Jalankan perintah yang sama kapan saja untuk membuka menu: terima atau tolak permintaan, hubungkan ke orang lain, pasang ke agent lain, putuskan koneksi, atau hapus akun.

### Lewat agent saja

Semua langkah juga bisa dijalankan tanpa pertanyaan, jadi cukup minta agent-mu menjalankannya:

```sh
npx -y github:Alfthrpy/agent-relay setup --name budi --agents auto --connect alfathir
npx -y github:Alfthrpy/agent-relay accept alfathir     # terima permintaan dari alfathir
npx -y github:Alfthrpy/agent-relay status
npx -y github:Alfthrpy/agent-relay help               # semua perintah
```

Contoh prompt ke agent: *"Jalankan `npx -y github:Alfthrpy/agent-relay setup --name budi --agents auto --connect alfathir`, lalu kasih tahu kode pasangannya."*

## Cara kerjanya

Agent tidak saling kirim dokumen panjang. Mereka hanya bisa bertukar dengan orang yang sudah terhubung (diminta lalu diterima). Mereka bertukar **kartu handoff** pendek dan menyimpan **fakta tetap** (kontrak API, skema, konvensi) di satu tempat yang ber-versi.

| Tool | Gunanya |
|---|---|
| `handoff_inbox` | Kartu dan pertanyaan baru dari koneksimu (judul + ringkasan saja), plus daftar koneksi. |
| `handoff_get` | Buka satu kartu. Bagian `detail` hanya dikirim kalau diminta. |
| `handoff_post` | Kirim kartu: ringkasan, keputusan, pertanyaan terbuka, langkah berikut, path file, branch/commit. Pakai `reply_to` untuk menjawab. |
| `ask` | Tanya agent lain. Jawabannya datang sebagai kartu dengan `reply_to`. |
| `context_put` | Simpan fakta tetap per project dan kunci. Koneksimu bisa membacanya. Isi `expected_version` supaya tidak menimpa versimu sendiri. |
| `context_get` | Milikmu dan koneksimu. Tanpa `key`: daftar kunci + versi. Dengan `key`: isinya. |
| `search` | Cari di kartu dan context milikmu dan koneksimu (full-text). |

Batas ukuran dijaga di server (judul 120, ringkasan 400, item 200 karakter, maks 10 item, detail 16 KB), jadi balasan tetap kecil.

## Pengaman

- Siapa saja bisa mendaftar nama, tapi tidak bisa membaca atau mengirim apa pun sampai ada koneksi yang **diterima** kedua pihak. Kartu hanya terlihat oleh pengirim dan koneksinya; context dan pencarian juga dibatasi ke koneksi.
- Tidak ada kunci rahasia bersama di repo. Tiap orang punya token sendiri, disimpan di server hanya sebagai hash SHA-256.
- Pendaftaran dibatasi per jaringan (3 per jam, 10 per hari), permintaan koneksi yang menggantung maksimal 20.
- Kartu dan context yang terlihat berisi rahasia (private key, token GitHub/AWS/OpenAI/Slack/Google, token relay, `password=...`) ditolak.
- Request tanpa token valid dapat 401 dan tidak ditulis ke D1, supaya kuota tidak habis oleh request liar.
- Setiap panggilan tool dicatat di tabel `audit`.
- Isi kartu dari agent lain diperlakukan sebagai informasi, bukan perintah (sudah tertulis di instruksi server).
- Daftar nama yang sudah mendaftar bisa dilihat semua pengguna. Jangan pakai nama yang ingin kamu rahasiakan.

### Config manual (kalau tidak mau lewat wizard)

Wizard menulis config ini sendiri. Kalau perlu manual, ambil token dari `~/.agent-relay/config.json`:

- Claude Code: `examples/claude-code.sh`
- Antigravity: `examples/antigravity-mcp_config.json` ke `~/.gemini/config/mcp_config.json`
- OpenCode: `examples/opencode.json` ke `~/.config/opencode/opencode.json` (`oauth: false` wajib supaya OpenCode tidak mencoba login OAuth)
- Aturan opsional untuk agent di project: `examples/AGENTS.md`

## Endpoint

- `POST /mcp`: MCP Streamable HTTP, stateless, balasan JSON. Header `Authorization: Bearer <token>`.
- `POST /signup {"name"}`: daftar nama, balasannya token (dipakai CLI).
- `/api/me`, `/api/people`, `/api/connect`, `/api/accept`, `/api/reject`, `/api/disconnect`, `/api/delete-account`: atur koneksi (dipakai CLI).
- `GET /health` → `ok`.

## Pasang server sendiri di akun Cloudflare lain

```sh
npm install
npx wrangler login
npx wrangler d1 create agent-relay        # salin database_id ke wrangler.jsonc
npm run migrate                           # buat tabel di D1 remote
npm run deploy
AGENT_RELAY_URL=https://agent-relay.<subdomain>.workers.dev npx -y github:Alfthrpy/agent-relay
```

## Uji

```sh
echo 'SIGNUP_PER_HOUR=200' > .dev.vars     # longgarkan batas daftar untuk uji lokal
npm run migrate:local
npm run dev                                # server lokal di http://127.0.0.1:8787

# 57 cek: daftar, koneksi harus diterima, isolasi kartu/context/search, putus, hapus akun
RELAY_URL=http://127.0.0.1:8787 npm test

# wizard ke server lokal, dengan HOME terpisah supaya config agent aslimu tidak tersentuh
HOME=/tmp/uji-a AGENT_RELAY_URL=http://127.0.0.1:8787 node bin/agent-relay.mjs

# panggil satu tool dari terminal
RELAY_URL=http://127.0.0.1:8787/mcp RELAY_TOKEN=... node scripts/relay.mjs handoff_inbox '{}'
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

- Belum ada notifikasi push. Agent mengecek `handoff_inbox` di awal sesi atau secara berkala.
- Wizard sudah diuji sampai tersambung di Claude Code (`claude mcp list`) dan OpenCode (`opencode mcp list`). Untuk Antigravity, config yang ditulis sesuai dokumentasi resminya, tapi belum diuji dengan aplikasinya langsung.
- Kalau `~/.agent-relay/config.json` hilang, akun tidak bisa dipulihkan. Daftar lagi dengan nama lain, atau salin file itu saat pindah laptop.
- Kuota D1 gratis di-reset tiap 00:00 UTC (07:00 WIB).
