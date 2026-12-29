// Halaman web. HTML dirender di server, semua teks di-escape, tanpa inline script.

import { waitUntil } from "cloudflare:workers";
import { AuthorizationError, CimdFetchError } from "@cloudflare/workers-oauth-provider";
import { HttpError, LIMITS, NAME_RE, SETUP_CMD, SLUG, ToolError, ago, clientIp, limited, nowIso, parseJson, readLimited } from "./lib.js";
import * as acc from "./accounts.js";
import { cardForAi, listCards, listReplies, listThread, loadCard, loadParent, markRead, markReadAll, markSeen, openAsks, releaseCard, REPLY_TEXT, runTool, seenMap } from "./tools.js";
import { clean, oneLine } from "./safety.js";
import { CSS, JS } from "./assets.js";
import { signal } from "./signal.js";
import { readAsk, tidy } from "./questions.js";
import { esc, excerpt, markdown } from "./markdown.js";
import * as proj from "./projects.js";
import { archivePage, archivedPage, decisionArgs, exportPage, homeProject, infoPage, newPage, pid, postProject, sendPage } from "./web-projects.js";
import FONT from "./inter.woff2";

export const SEC = {
  "x-content-type-options": "nosniff",
  // Bukan no-referrer: itu membuat browser mengirim "Origin: null" dan form sendiri ikut ditolak.
  "referrer-policy": "same-origin",
  "x-frame-options": "DENY",
  "strict-transport-security": "max-age=31536000",
  "cross-origin-opener-policy": "same-origin",
  "permissions-policy": "camera=(), microphone=(), geolocation=()",
};
const csp = (formAction) => `default-src 'none'; style-src 'self'; script-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'${formAction ? "; form-action 'self'" : ""}`;

function html(body, { status = 200, headers, oauth = false } = {}) {
  const h = new Headers(headers);
  for (const [k, v] of Object.entries(SEC)) h.set(k, v);
  // Halaman izin OAuth berakhir dengan redirect ke aplikasi lain, yang akan diblokir oleh form-action.
  h.set("content-security-policy", csp(!oauth));
  h.set("content-type", "text/html; charset=utf-8");
  h.set("cache-control", "no-store");
  return new Response(body, { status, headers: h });
}

export const redirect = (to, cookie) => new Response(null, { status: 303, headers: { location: to, "cache-control": "no-store", ...(cookie ? { "set-cookie": cookie } : {}) } });

const icon = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
export const I = {
  plus: icon("M12 5v14M5 12h14"),
  inbox: icon("M4 13l3-8h10l3 8v6H4zM4 13h5l1 3h4l1-3h5"),
  send: icon("M4 12l16-8-6 16-3-7z"),
  people: icon("M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2.5 20c0-4 3-6 6.500-6s6.500 2 6.500 6M16 4.500a3.500 3.500 0 010 6.500M18 14.500c2.300.800 3.500 2.700 3.500 5.500"),
  settings: icon("M4 7h9M17 7h3M4 17h3M11 17h9M15 9.500a2.500 2.500 0 100-5 2.500 2.500 0 000 5zM9 19.500a2.500 2.500 0 100-5 2.500 2.500 0 000 5z"),
  copy: icon("M9 9h11v11H9zM5 15H4V4h11v1"),
  file: icon("M6 3h8l4 4v14H6zM14 3v4h4"),
  back: icon("M15 5l-7 7 7 7"),
  reply: icon("M10 6l-6 6 6 6M4 12h9c4 0 7 2 7 6"),
  sent: icon("M5 12.500l4.500 4.500L19 7.500"),
  menu: icon("M4 7h16M4 12h16M4 17h16"),
  home: icon("M4 11l8-7 8 7v9H4zM10 20v-6h4v6"),
  ask: icon("M12 21a9 9 0 100-18 9 9 0 000 18zM9.500 9.500a2.500 2.500 0 114 2c-1 .700-1.500 1.200-1.500 2.300M12 17v.100"),
  decide: icon("M12 21a9 9 0 100-18 9 9 0 000 18zM8 12.500l2.800 2.800L16 9.500"),
  note: icon("M5 6h14M5 10h14M5 14h14M5 18h8"),
  read: icon("M1.500 12.500l4.500 4.500L15.500 7.500M11.500 16l1 1L22 7.500"),
  check: icon("M5 12.500l4.500 4.500L19 7.500"),
  shield: icon("M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6zM12 8v5M12 16v.500"),
};
const LOGO = `<svg class="logo" viewBox="0 0 32 32" aria-hidden="true"><path d="M4 11h20l-6-6M28 21H8l6 6"/></svg>`;
export const cap = (name) => esc(name.charAt(0).toUpperCase() + name.slice(1));

export const notes = (error, flash) => `${error ? `<p class="msg err" role="alert">${esc(error)}</p>` : ""}${flash ? `<p class="msg ok" role="status">${esc(flash)}</p>` : ""}`;
// Berubah setiap kali isi CSS/JS berubah, supaya browser tidak memakai versi lama.
const REV = [...(CSS + JS)].reduce((n, c) => (Math.imul(n, 31) + c.charCodeAt(0)) >>> 0, 7).toString(36);
const doc = (title, cls, body) => `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#ffffff" media="(prefers-color-scheme:light)"><meta name="theme-color" content="#161817" media="(prefers-color-scheme:dark)"><title>${esc(title)} · Relay</title><link rel="preload" href="/inter.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/style.css?v=${REV}"><script src="/app.js?v=${REV}" defer></script></head><body class="${cls}">${body}</body></html>`;

// Halaman lepas: izin aplikasi, sambutan, dan pesan kesalahan.
const page = (title, content) => doc(title, "solo", `<main><a class="brand" href="/">${LOGO}Relay</a><h1>${esc(title)}</h1>${content}</main>`);

const gate = (title, content, error) => doc(title, "gate", `<main><a class="brand" href="/">${LOGO}Relay</a><h1>${esc(title)}</h1>${notes(error)}${content}</main>`);

// ---------- kerangka aplikasi: teman di kiri, percakapan di kanan ----------

export const face = (name) => `<span class="av" aria-hidden="true">${name === "*" ? I.people : esc(name.slice(0, 1).toUpperCase())}</span>`;
const threadUrl = (name) => `/app?t=${encodeURIComponent(name)}`;
const writeUrl = (name) => `${threadUrl(name)}&v=kirim`;
export const groupUrl = (id) => `/app?p=${id}`;
export const sendUrl = (id) => `/app?p=${id}&v=kiriman`;
// Browser mengubahnya jadi jam setempat; tanpa skrip tetap terbaca sebagai "5 menit lalu".
export const stamp = (at) => `<time datetime="${esc(at)}">${ago(at)}</time>`;
const tick = (read) => `<span class="tick${read ? " seen" : ""}" role="img" aria-label="${read ? "Dibaca" : "Terkirim"}" title="${read ? "Dibaca" : "Terkirim"}">${read ? I.read : I.sent}</span>`;
export const HELD = "Ditahan, perlu kamu tinjau";

// Hanya ada empat hal yang dipindahkan lewat relay, ditambah jawabannya. Nama dan gambarnya sama di semua halaman.
export const TYPE = { note: ["Konteks", I.note], doc: ["Dokumen", I.file], decision: ["Keputusan", I.decide], question: ["Pertanyaan", I.ask], answer: ["Jawaban", I.reply] };
export const typeOf = (c) => (c.kind === "question" || c.kind === "answer" ? c.kind : docName(c) ? "doc" : c.decisions && !c.dlen && !c.detail ? "decision" : "note");
const DOT = '<i class="fresh" role="img" aria-label="Belum dibuka" title="Belum dibuka"></i>';
export const dot = (on) => (on ? DOT : "");
// Satu baris daftar: gambar jenisnya, judul, keterangan kecil, dan paling banyak satu tindakan di kanan.
export const line = (type, title, small, right = "", { fresh, cls = "", after = "" } = {}) =>
  `<li${cls && ` class="${cls}"`}><span class="ic" title="${TYPE[type][0]}">${TYPE[type][1]}</span><span class="body"><span class="t">${title}${dot(fresh)}</span><small>${small}</small>${after}</span>${right}</li>`;
export const cardLink = (id, title, held) => `<a href="/app/card?id=${Number(id)}">${held ? HELD : esc(tidy(title))}</a>`;
export const answerBtn = (id) => `<a class="btn quiet" href="/app/send?reply=${Number(id)}">Jawab</a>`;
// Satu pertanyaan dengan isinya, sama bentuknya di semua halaman. do: tombol di bawahnya.
export function askItem(c, me, { small = "", max = 5, fresh, buttons = "", foot = "" } = {}) {
  const q = readAsk(c);
  const left = q.items.length - max;
  const whom = c.ask_to ? `<b>Untuk ${c.ask_to === me ? "kamu" : cap(c.ask_to)}</b>, ` : "";
  const by = `${whom ? "dari" : "Dari"} ${c.from_owner === me ? "kamu" : cap(c.from_owner)}, ${stamp(c.created_at)}`;
  const extra = q.items.length && q.rest ? oneLine(q.rest) : "";
  return `<li class="q"><small>${whom}${by}${small}</small><strong>${`<a href="/app/card?id=${Number(c.id)}">${esc(q.title)}</a>`}${dot(fresh)}</strong>${q.items.length ? `<ol>${q.items.slice(0, max).map((s) => `<li>${esc(s)}</li>`).join("")}</ol>${left > 0 ? `<a class="rest" href="/app/card?id=${Number(c.id)}">${left} pertanyaan lagi</a>` : ""}` : ""}${extra ? `<p>${esc(extra.length > 220 ? `${extra.slice(0, 219)}…` : extra)}</p>` : ""}${q.tag && !c.ask_to ? `<small class="tag">${esc(q.tag)}</small>` : ""}${foot}${buttons ? `<div class="do">${buttons}</div>` : ""}</li>`;
}
export const askCount = (c) => readAsk(c).items.length;
// Menandai pertanyaan yang sudah terjawab di tempat lain, dan membukanya lagi. Hanya untuk penanya dan pemilik project.
export const markBtn = (project, card, { undo = false, from = "" } = {}) =>
  `<form method="post" action="/app/project" data-stay${undo ? "" : ' data-undo="ask-open"'}><input type="hidden" name="id" value="${Number(project)}"><input type="hidden" name="card" value="${Number(card)}"><input type="hidden" name="from" value="${from}"><button name="do" value="${undo ? "ask-open" : "close"}" class="quiet">${undo ? "Buka lagi" : `${I.check}Tandai terjawab`}</button></form>`;
export const sect = (label, body, n = 0, more = "") => `<section><div class="sh"><h2>${label}${n ? `<span>${n}</span>` : ""}</h2>${more}</div>${body}</section>`;
// Satu bentuk penyaring untuk semua daftar: kotak cari dan pilihan. Berubah langsung saat dipakai; tombolnya untuk tanpa skrip.
export const sieve = (action, hidden, { q, what, selects = [] }, extra = "") => {
  const pick = ([name, label, value, options]) =>
    options.length ? `<select name="${name}" aria-label="${label}"${value ? ' class="on"' : ""}><option value="">${label}</option>${options.map(([v, text]) => `<option value="${esc(v)}"${v === value ? " selected" : ""}>${esc(text)}</option>`).join("")}</select>` : "";
  return `<form action="${action}" class="sieve" role="search">${Object.entries(hidden).map(([k, v]) => `<input type="hidden" name="${k}" value="${esc(v)}">`).join("")}${q == null ? "" : `<input type="search" name="q" value="${esc(q)}" maxlength="100" placeholder="${what}" aria-label="${what}" autocomplete="off">`}${selects.map(pick).join("")}<noscript><button class="quiet">Terapkan</button></noscript>${extra}</form>`;
};
const TYPES = [["note", "Konteks"], ["doc", "Dokumen"], ["decision", "Keputusan"], ["question", "Pertanyaan"], ["answer", "Jawaban"]];
const typeParam = (q) => (Object.hasOwn(TYPE, q?.get("k") || "") ? q.get("k") : "");
const withQuery = (url, o) => {
  const u = new URLSearchParams(Object.entries(o).filter(([, v]) => v));
  return u.size ? `${url}${url.includes("?") ? "&" : "?"}${u}` : url;
};
export const blank = (text) => `<p class="blank">${text}</p>`;
// Contoh kalimat untuk AI. Inilah cara utama memakai relay; halaman web hanya untuk memantau.
export const say = (lines, foot = "") => `<aside class="tell"><h2>Bilang ke AI-mu</h2><ul>${lines.map(([label, text], i) => `<li><small>${label}</small><div><span id="say${i}">${esc(text)}</span><button type="button" class="link" data-copy="say${i}" aria-label="Salin kalimat ini">${I.copy}</button></div></li>`).join("")}</ul>${foot}<p class="dim">AI-mu belum terhubung? <a href="/app/settings">Hubungkan dulu</a>, cukup sekali.</p></aside>`;

// Isi daftar kiri: project di atas, lalu satu baris per teman, yang paling baru dulu. "*" adalah kiriman untuk semua teman.
export async function chats(env, me, { opened = 0 } = {}) {
  const [links, groups, got, fresh, seen] = await Promise.all([
    acc.describeLinks(env, me),
    proj.myProjects(env, me),
    listCards(env, me, { includeRead: true, limit: 100 }),
    listCards(env, me, { limit: 99 }),
    seenMap(env, me),
  ]);
  // opened: kartu yang sedang dibuka lewat permintaan ini, jadi tidak lagi dihitung.
  const unread = fresh.filter((c) => (c.id !== opened || c.quarantined) && c.id > (seen.get(c.project_id ? `p:${c.project_id}` : c.from_owner) || 0));
  const peers = links.connected.map((p) => p.name);
  const people = new Map([...peers].sort().map((name) => [name, { name, unread: 0 }]));
  if (peers.length > 1) people.set("*", { name: "*", unread: 0 });
  const projects = groups.filter((g) => !g.archived_at).map((group) => ({ group, unread: 0 }));
  let total = 0;
  for (const c of unread) {
    const row = c.project_id ? projects.find((x) => x.group.id === c.project_id) : people.get(c.from_owner);
    if (!row) continue;
    row.unread++;
    total++;
  }
  return { links, peers, groups, projects, got, held: fresh.filter((c) => c.quarantined), unread: total, rows: [...people.values()] };
}

// current: nama teman, "p:<id>" untuk project, atau "/halaman". Titik dua tidak pernah ada di nama orang.
export function app(me, title, { data, current = "", main, focus = "main", status = 200 }) {
  const count = (n) => (n ? `<b aria-label="${n} belum dibaca">${n}</b>` : "");
  const link = (key, href, n, inner) => `<li><a class="chat${n ? " new" : ""}" href="${href}"${key === current ? ' aria-current="page"' : ""}>${inner}</a></li>`;
  const project = ({ group: g, unread }) => link(`p:${g.id}`, groupUrl(g.id), unread, `<span class="body"><strong>${esc(g.title)}</strong>${g.question_count ? `<small>${g.question_count} belum dijawab</small>` : ""}</span>${count(unread)}`);
  const row = (c) => link(c.name, threadUrl(c.name), c.unread, `${face(c.name)}<span class="body"><strong>${c.name === "*" ? "Semua teman" : cap(c.name)}</strong></span>${count(c.unread)}`);
  const ask = (p) => `<li class="ask"><p><strong>${cap(p.name)}</strong> ingin terhubung. Cocokkan kode <strong>${esc(p.code)}</strong> lewat chat.</p>${personForm("accept", p.name, "Terima", "")}${personForm("reject", p.name, "Tolak")}</li>`;
  const at = (id) => (current === id ? ' aria-current="page"' : "");
  return html(
    doc(
      `${data.unread ? `(${data.unread}) ` : ""}${title}`,
      `app on-${focus}`,
      `<aside class="side"><header><a class="brand" href="/app">${LOGO}Relay</a></header>
<ul id="people"><li><a class="chat" href="/app"${at("home")}>${I.home}<span class="body"><strong>Beranda</strong></span></a></li>${data.links.incoming.map(ask).join("")}<li class="sect"><h2>Project</h2><a href="/app/project/new"${at("/project")}>Buat baru</a></li>${data.projects.map(project).join("")}${data.projects.length ? "" : '<li class="none">Kumpulkan konteks, dokumen, keputusan, dan pertanyaan satu pekerjaan di satu tempat.</li>'}${data.groups.some((g) => g.archived_at) ? `<li class="none"><a href="/app/project/archived"${at("/archived")}>Arsip project</a></li>` : ""}
<li class="sect"><h2>Teman</h2></li>${data.rows.map(row).join("")}${data.rows.length ? "" : '<li class="none">Temanmu akan muncul di sini.</li>'}</ul><footer><a href="/app/people"${at("/people")}>${I.plus}Tambah teman</a><a href="/app/settings"${at("/settings")}>${I.settings}Pengaturan</a></footer></aside><main>${main}</main>`
    ),
    { status }
  );
}

const personForm = (action, name, label, cls = "quiet") =>
  `<form method="post" action="/app/people"><input type="hidden" name="name" value="${esc(name)}"><button name="do" value="${action}" class="${cls}">${label}</button></form>`;
// Tanpa back, tombol kembali hanya ada di HP dan menuju daftar.
export const bar = (title, right = "", back = "", cls = "", img = I.back) => `<header class="bar${cls && ` ${cls}`}"><a class="back${back ? " show" : ""}${img === I.menu ? " menu" : ""}" href="${back || "/app?list"}" aria-label="${img === I.menu ? "Menu" : "Kembali"}">${img}</a>${title}<span class="acts">${right}</span></header>`;

// ---------- keamanan form ----------

// Cookie sudah SameSite=Lax; Origin diperiksa juga supaya form dari situs lain selalu ditolak.
async function form(request, env) {
  const origin = request.headers.get("origin");
  if (origin !== new URL(env.PUBLIC_URL).origin) throw new HttpError(403, "Permintaan ditolak: asal halaman tidak cocok.");
  if (!/^application\/x-www-form-urlencoded\b/i.test(request.headers.get("content-type") || "")) throw new HttpError(415, "Format form tidak didukung.");
  return new URLSearchParams(await readLimited(request, LIMITS.form));
}

const safeNext = (v) => (typeof v === "string" && v.length < 4000 && (v.startsWith("/authorize?") || v.startsWith("/cli?") || v === "/app") ? v : "/app");

// ---------- masuk dan daftar ----------

const loginPage = (next, error, status = 200) =>
  html(
    gate(
      "Masuk",
      `<form method="post" action="/login" id="login" ><input type="hidden" name="next" value="${esc(next)}">
<label>Kode masuk atau token<input type="password" name="secret" autocomplete="current-password" required autofocus></label>
<button class="wide">Masuk</button></form>
<details class="help"><summary>Dari mana kodenya?</summary><p>Token muncul saat kamu pertama kali bergabung. Kalau relay sudah terpasang di komputermu, jalankan ini untuk mendapat tautan masuk:</p><pre>${esc(SETUP_CMD)} web</pre></details>
<p class="dim">Belum punya akun? Minta tautan undangan ke teman kantormu.</p>`,
      error
    ),
    { status }
  );

const joinPage = (error, name = "", status = 200) =>
  html(
    gate(
      "Gabung ke Relay",
      `<p class="lead">Tulis nama panggilanmu, dan kamu langsung terhubung dengan teman yang mengundang.</p>
<form method="post" action="/join" id="join"><label id="code">Kode undangan<input name="invite" autocomplete="off" required></label>
<label>Nama panggilan<input name="name" value="${esc(name)}" placeholder="mis. budi" pattern="[a-z][a-z0-9_\\-]{1,23}" title="Huruf kecil dan angka, minimal 2 karakter" autocapitalize="none" autocomplete="username" required><small>Huruf kecil, tanpa spasi. Teman memakai nama ini untuk mengirim ke kamu.</small></label>
<button class="wide">Gabung</button></form>
<details class="help"><summary>Lebih suka lewat terminal?</summary><pre id="cli">${esc(SETUP_CMD)} setup --invite KODE</pre></details>`,
      error
    ),
    { status }
  );

const tokenBox = (token) => `<section class="token"><h2>Simpan kunci akunmu</h2><p>Dipakai untuk masuk lagi dari perangkat lain. Hanya muncul sekali ini, dan jangan dibagikan atau ditempel ke chat AI.</p>
<div class="copyrow"><code id="tok">${esc(token)}</code><button type="button" data-copy="tok">${I.copy}Salin</button></div></section>`;

// Langkah menghubungkan tiap AI. Dipakai setelah daftar dan di Pengaturan.
const connectGuide = (env) => {
  const url = `<div class="copyrow"><code id="mcp">${esc(env.PUBLIC_URL)}/mcp</code><button type="button" data-copy="mcp">${I.copy}Salin</button></div>`;
  return `<div class="guide">
<details name="ai" open><summary>Claude (web dan aplikasi)</summary><ol><li>Buka Settings, lalu Connectors, lalu Add custom connector.</li><li>Tempel alamat ini, lalu tekan Izinkan saat diminta.${url}</li></ol></details>
<details name="ai"><summary>ChatGPT</summary><ol><li>Nyalakan Developer mode di Settings. Di akun kantor, admin yang mengaktifkannya.</li><li>Tekan tombol tambah, lalu Add custom MCP server.</li><li>Tempel <code>${esc(env.PUBLIC_URL)}/mcp</code>, pilih OAuth, lalu tekan Izinkan.</li></ol></details>
<details name="ai"><summary>Claude Code, OpenCode, Antigravity</summary><p>Jalankan di terminal. Browser akan terbuka, lalu tekan <strong>Izinkan</strong>:</p><pre>${esc(SETUP_CMD)} login</pre></details>
<details name="ai"><summary>Gemini dan AI lain</summary><p>Tidak perlu dihubungkan. Untuk mengirim, buka teman atau project lalu tekan <strong>Kirim manual</strong>. Untuk menerima, tekan <strong>Salin untuk AI</strong> lalu tempel ke AI-mu.</p></details></div>
<p class="dim">Setelah terhubung, cukup bilang ke AI-mu: <strong>“kirim konteks ini ke budi”</strong> atau <strong>“cek inbox relay”</strong>.</p>`;
};

// ---------- kirim dari AI tanpa MCP ----------

const TEMPLATE = `Rangkum konteks pekerjaan kita untuk agent AI rekan saya. Balas hanya dengan format di bawah, teks polos, tanpa blok kode.
Aturan: jangan menebak. "Fakta" hanya untuk hal yang benar-benar ada di percakapan atau file ini, dan wajib diakhiri "| sumber: ...". Yang tidak punya sumber masuk "Asumsi". Hapus bagian yang kosong. Jangan sertakan password, token, atau API key.

Judul: (maks 120 karakter)
Ringkasan: (maks 2 kalimat, 400 karakter)
Fakta:
- (pernyataan) | sumber: (file, tautan, atau siapa yang bilang)
Asumsi:
- ...
Keputusan:
- ...
Pertanyaan:
- ...
Langkah berikut:
- ...
Detail:
(opsional, penjelasan panjang)`;

const HEADINGS = {
  judul: "title",
  ringkasan: "summary",
  fakta: "facts",
  asumsi: "assumptions",
  keputusan: "decisions",
  pertanyaan: "open_questions",
  "langkah berikut": "next_steps",
  detail: "detail",
};

// Teks atau file .md biasa: isinya dikirim utuh, judul dan ringkasan dikutip dari baris awalnya.
// Tidak ada yang ditandai sebagai fakta, jadi pembaca melihatnya sebagai belum terverifikasi.
function freeText(text) {
  const body = clean(text).trim();
  if (!body) throw new ToolError("Tempel teks atau pilih file dulu.");
  if (body.length > LIMITS.detail) throw new ToolError(`Terlalu panjang: ${body.length.toLocaleString("id-ID")} karakter, maksimal ${LIMITS.detail.toLocaleString("id-ID")}. Bagi jadi beberapa kiriman.`);
  return { ...excerpt(body, oneLine), detail: body };
}

// Balasan AI berformat template diurai jadi bagian-bagian kartu. Selain itu diperlakukan sebagai teks biasa.
export function parsePaste(text) {
  const parts = {};
  let cur = null;
  for (const line of clean(text).split("\n")) {
    const m = cur === "detail" ? null : line.match(/^[\s#*_]*(judul|ringkasan|fakta|asumsi|keputusan|pertanyaan|langkah berikut|detail)[*_\s]*:[*_\s]*(.*)$/i);
    if (m) {
      cur = HEADINGS[m[1].toLowerCase()];
      parts[cur] = m[2].trim() ? [m[2]] : [];
    } else if (cur) parts[cur].push(line);
  }
  if (!parts.title?.length || !parts.summary?.length) {
    const c = freeText(text);
    // Pesan pendek sudah utuh di judulnya, jadi tidak ikut terhitung sebagai dokumen.
    return c.detail === c.title ? { title: c.title, summary: c.summary } : c;
  }
  const items = (k) => (parts[k] || []).map((s) => s.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, "").trim()).filter((s) => s && s !== "-");
  const args = { title: oneLine(parts.title.join(" ")), summary: oneLine(parts.summary.join(" ")) };
  const facts = items("facts").map((s) => {
    const m = s.match(/^(.*?)\s*\|\s*sumber\s*:\s*(.+)$/i);
    if (!m) throw new ToolError(`Fakta tanpa sumber: "${s.slice(0, 80)}". Tambahkan "| sumber: ..." atau pindahkan ke Asumsi.`);
    return { claim: m[1], source: m[2] };
  });
  if (facts.length) args.facts = facts;
  for (const k of ["assumptions", "decisions", "open_questions", "next_steps"]) if (items(k).length) args[k] = items(k);
  const detail = (parts.detail || []).join("\n").trim();
  if (detail) args.detail = detail;
  return args;
}

// ---------- kirim manual ----------

const KINDS = { note: ["Konteks atau dokumen", "Teks atau file .md untuk dibaca AI mereka."], question: ["Pertanyaan", "Tetap terlihat sampai dijawab. Kalau banyak, tulis 1. 2. 3."], decision: ["Keputusan", "Satu baris, satu keputusan. Dipegang semua orang dan AI-nya."] };

export const datalist = (cats) => `<datalist id="cats">${cats.map((c) => `<option value="${esc(c.name)}">`).join("")}</datalist>`;

// to: { field, value, url, back, label, kinds, categories } menentukan tujuan, orang (to) atau project (p).
export function composePage(me, data, to, { values = {}, error } = {}) {
  const { reply, replace } = values;
  const kinds = to.kinds.filter((k) => !(reply && k === "question") && !(replace && k !== "decision"));
  const kind = kinds.includes(values.kind) ? values.kind : kinds[0];
  const pick = kinds.length < 2 ? `<input type="hidden" name="kind" value="${kind}">` : `<div class="kinds" role="radiogroup" aria-label="Apa yang dikirim">${kinds.map((k) => `<label><input type="radio" name="kind" value="${k}"${k === kind ? " checked" : ""}><span><strong>${k === "note" && reply ? "Jawaban" : KINDS[k][0]}</strong><small>${k === "note" && reply ? "Pertanyaannya dianggap selesai." : KINDS[k][1]}</small></span></label>`).join("")}</div>`;
  const about = reply ? `<p class="replying"><input type="hidden" name="reply" value="${esc(reply.id)}">${reply.kind === "question" ? "Pertanyaan" : "Kiriman"} ${cap(reply.from_owner)}<strong>${esc(readAsk(reply).title)}</strong></p>${askCount(reply) ? `<ol class="toanswer">${readAsk(reply).items.map((s) => `<li>${esc(s)}</li>`).join("")}</ol>` : ""}` : replace ? `<p class="replying"><input type="hidden" name="replaces" value="${esc(replace.ref)}">Keputusan yang diganti<strong>${esc(oneLine(replace.text))}</strong></p>` : "";
  const title = reply ? "Jawab" : replace ? "Ganti keputusan" : "Kirim manual";
  const hint = replace ? "Tulis keputusan yang baru" : reply ? "Tulis jawabannya di sini" : "Tulis atau tempel di sini. File .md juga bisa langsung diseret ke halaman ini.";
  const gemini = `<details class="help"><summary>Pakai Gemini atau AI lain yang tidak bisa dihubungkan?</summary><ol><li>Salin perintah ini, lalu tempel ke AI-mu.<br><button type="button" class="quiet" data-copy="tpl">${I.copy}Salin perintah rangkum</button></li><li>Tempel jawabannya ke kotak di atas, lalu kirim.</li></ol><pre id="tpl" hidden>${esc(TEMPLATE)}</pre></details>`;
  return app(me, title, {
    data,
    current: to.current,
    status: error ? 400 : 200,
    main: `${bar(`<h1>${title}</h1>`, "", to.back)}<div class="scroll"><form method="post" action="/app/send" id="send" data-done class="col" data-url="${esc(to.url)}"><input type="hidden" name="${to.field}" value="${esc(to.value)}">${values.project ? `<input type="hidden" name="project" value="${esc(values.project)}">` : ""}
${notes(error)}<p class="dest">Ke <strong>${to.label}</strong></p>${about}${pick}
<div class="box"><ul id="files" hidden></ul><textarea id="text" name="text" rows="8" required aria-label="Isi kiriman" placeholder="${hint}">${esc(values.text)}</textarea>
<div class="tools"><label class="filebtn" hidden>${I.file}Pilih file .md<input type="file" id="file" multiple accept=".md,.markdown,.txt,text/plain,text/markdown"></label><span id="count" aria-live="polite" data-max="${LIMITS.detail}"></span></div></div>
${to.people?.length && kinds.includes("question") ? `<label class="catin forin">Untuk siapa<select name="for"><option value="">Siapa saja di project</option>${to.people.map((n) => `<option value="${esc(n)}"${values.for === n ? " selected" : ""}>${esc(n.charAt(0).toUpperCase() + n.slice(1))}</option>`).join("")}</select></label>` : ""}${to.categories ? `<label class="catin">Kategori <span class="dim">(opsional)</span><input name="category" list="cats" value="${esc(values.category ?? reply?.category ?? replace?.category ?? "")}" maxlength="${LIMITS.category}" placeholder="mis. Login" autocomplete="off"></label>${datalist(to.categories)}` : ""}<button class="go">Kirim</button>${reply || replace ? "" : gemini}</form></div>`,
  });
}

export const sentNote = (sent, name) => (!sent ? "" : sent.flags ? `<p class="msg err" role="status">Terkirim ke ${name}, tapi ditandai (${esc(sent.flags)}). Penerima perlu meninjaunya dulu.</p>` : `<p class="msg ok" role="status">Terkirim ke ${name}. AI-nya sudah bisa membacanya.</p>`);

const unknownPerson = (me, data) => app(me, "Tambah teman", { data, current: "/people", main: addFriend(data, me), status: 404 });

async function writePage(env, me, to, { data, values, error } = {}) {
  data = await (data ?? chats(env, me));
  if (!data.rows.some((c) => c.name === to)) return unknownPerson(me, data);
  return composePage(me, data, { field: "to", value: to, url: writeUrl(to), back: threadUrl(to), current: to, label: to === "*" ? "semua teman" : cap(to), kinds: values?.reply ? ["note"] : ["note", "question"] }, { values, error });
}

// ---------- satu teman ----------

// Semua yang pernah dipindahkan antara saya dan teman ini, terbaru dulu.
async function threadPage(env, me, to, { sent, data, q } = {}) {
  const [loaded, cards] = await Promise.all([data ?? chats(env, me), listThread(env, me, to)]);
  data = loaded;
  if (!data.rows.some((c) => c.name === to)) return unknownPerson(me, data);
  const all = to === "*";
  const name = all ? "semua teman" : cap(to);
  const menu = all ? "" : `<details class="more"><summary aria-label="Pilihan">Putuskan</summary>${personForm("disconnect", to, `Ya, putuskan ${cap(to)}`, "danger")}</details>`;
  const row = (c) => {
    const mine = c.from_owner === me;
    const type = typeOf(c);
    if (c.quarantined) return line("note", cardLink(c.id, c.title, true), `Dari ${cap(c.from_owner)}, ${stamp(c.created_at)}`, "", { cls: "hold" });
    const state = !mine ? "" : c.flags ? '<span class="held">Ditinjau penerima dulu</span>' : c.to_owner ? tick(c.is_read) : "";
    const right = c.kind !== "question" || c.answered ? state : mine ? `<span class="wait">Menunggu jawaban</span>${state}` : answerBtn(c.id);
    return line(type, cardLink(c.id, c.title), `${TYPE[type][0]} dari ${mine ? "kamu" : cap(c.from_owner)}, ${stamp(c.created_at)}${c.kind === "question" && c.answered ? ", sudah dijawab" : ""}`, right, { fresh: !mine && !c.opened });
  };
  const f = { k: typeParam(q), w: ["me", "them"].includes(q?.get("w")) ? q.get("w") : "", q: oneLine(q?.get("q") || "").slice(0, 100) };
  const hit = (c) =>
    (!f.w || (c.from_owner === me) === (f.w === "me")) && (!(f.k || f.q) || !c.quarantined) && (!f.k || typeOf(c) === f.k) && (!f.q || `${c.title}\n${c.summary}\n${c.files || ""}`.toLowerCase().includes(f.q.toLowerCase()));
  const some = cards.filter(hit);
  const last = Math.max(0, ...cards.filter((c) => c.from_owner !== me).map((c) => c.id));
  const filter = cards.length ? sieve("/app", { t: to }, { q: f.q, what: "Cari kiriman", selects: [["k", "Semua jenis", f.k, TYPES], ...(all ? [] : [["w", "Dari siapa saja", f.w, [["them", `Dari ${to}`], ["me", "Dari kamu"]]]])] }) : "";
  const list = some.length ? `<ul class="lines">${some.map(row).join("")}</ul>` : blank(cards.length ? "Tidak ada yang cocok." : all ? "Belum ada. Yang kamu kirim ke sini sampai ke semua temanmu." : `Belum ada yang dipindahkan antara kamu dan ${name}. Mulai dengan salah satu kalimat untuk AI-mu.`);
  const tell = all
    ? [["Kirim", "kirim konteks ini ke semua temanku lewat relay"]]
    : [["Kirim konteks atau dokumen", `kirim konteks ini ke ${to} lewat relay`], ["Baca kiriman", `cek kiriman dari ${to} di relay`], ["Tanya", `tanyakan ke ${to} lewat relay: `]];
  return app(me, (all ? "Semua teman" : name).replace(/&#\d+;/g, ""), {
    data,
    current: to,
    main: `${bar(`${face(to)}<h1>${all ? "Semua teman" : name}</h1>`, `${menu}<a class="btn quiet" href="${esc(writeUrl(to))}">Kirim manual</a>`)}<div class="scroll">${sentNote(sent, name)}<div class="ws"><div class="brief"><div>${filter}<div id="live" data-url="${esc(withQuery(threadUrl(to), f))}">${list}<i hidden data-seen="${last}"></i></div></div>${say(tell)}</div></div></div>`,
  });
}

// ---------- beranda ----------

async function homePage(env, me, q, zone) {
  const t = q.get("t");
  const p = q.get("p");
  const loading = chats(env, me);
  if (p != null) return q.get("v") === "kiriman" ? sendPage(env, me, pid(p), { data: loading }) : homeProject(env, me, pid(p), { data: loading, zone });
  if (t != null) {
    const to = t === "*" || NAME_RE.test(t) ? t : "";
    return q.get("v") === "kirim" ? writePage(env, me, to, { data: loading }) : threadPage(env, me, to, { data: loading, q });
  }
  const [data, asks] = await Promise.all([loading, openAsks(env, me)]);
  const focus = q.has("list") ? "list" : "main";
  if (!data.rows.length && !data.projects.length) return data.groups.length ? archivedPage(me, data, focus) : html(start(env, me, data));

  const place = (c) => {
    const g = c.project_id && data.groups.find((x) => x.id === c.project_id);
    return `${cap(c.from_owner)}${g ? ` di <a href="${groupUrl(g.id)}">${esc(g.title)}</a>` : ""}, ${stamp(c.created_at)}`;
  };
  const todo = [
    ...data.held.map((c) => line("note", cardLink(c.id, c.title, true), `Kiriman ${place(c)}. AI-mu belum bisa membacanya.`, `<a class="btn quiet" href="/app/card?id=${Number(c.id)}">Tinjau</a>`, { cls: "hold" })),
    ...asks.map((c) => line("question", cardLink(c.id, c.title), `Pertanyaan ${place(c)}${askCount(c) ? `, ${askCount(c)} butir` : ""}`, answerBtn(c.id))),
  ];
  const waiting = new Set(asks.map((c) => c.id));
  const arrived = data.got.filter((c) => !c.quarantined && !waiting.has(c.id));
  const from = (c) => (c.project_id ? `p:${c.project_id}` : c.from_owner);
  const places = [...data.projects.map((x) => [`p:${x.group.id}`, x.group.title]), ...data.peers.map((n) => [n, n.charAt(0).toUpperCase() + n.slice(1)])].filter(([v]) => arrived.some((c) => from(c) === v));
  const k = typeParam(q);
  const w = places.some(([v]) => v === q.get("w")) ? q.get("w") : "";
  const news = arrived.filter((c) => (!k || typeOf(c) === k) && (!w || from(c) === w)).slice(0, k || w ? 30 : 8);
  const filter = arrived.length > 1 ? sieve("/app", {}, { selects: [["k", "Semua jenis", k, TYPES], ["w", "Dari mana saja", w, places]] }) : "";
  const slug = data.projects[0]?.group.slug;
  const friend = data.peers[0] || "budi";
  const dest = slug ? `project ${slug}` : friend;
  return app(me, "Beranda", {
    data,
    current: "home",
    focus,
    main: `${bar("<h1>Beranda</h1>", "", "", "", I.menu)}<div class="scroll"><div id="live" class="ws" data-url="${esc(withQuery("/app", { k, w }))}"><p class="intro"><strong>Tempat AI kalian saling titip konteks.</strong> Kamu bilang ke AI-mu, AI temanmu langsung bisa membacanya. Tidak perlu lagi kirim file .md lewat WhatsApp.</p>
<div class="brief"><div>${sect("Perlu kamu", todo.length ? `<ul class="lines">${todo.join("")}</ul>` : blank("Tidak ada yang menunggu kamu."), todo.length)}
${sect("Baru sampai", news.length ? `<ul class="lines">${news.map((c) => line(typeOf(c), cardLink(c.id, c.title), `${TYPE[typeOf(c)][0]} dari ${place(c)}`, "", { fresh: !c.is_read })).join("")}</ul>` : blank(k || w ? "Tidak ada yang cocok." : "Belum ada kiriman dari temanmu."), 0, filter)}</div>
${say([["Kirim konteks atau dokumen", `kirim konteks ini ke ${dest} lewat relay`], ["Baca kiriman", slug ? `cek project ${slug} di relay, lalu lanjutkan kerjaanku` : "cek relay, ada kiriman baru?"], ["Tanya", `tanyakan ke ${dest} lewat relay: `], ...(slug ? [["Catat keputusan", `catat keputusan di project ${slug} lewat relay: `]] : [])])}</div></div></div>`,
  });
}

// Layar pertama, selama belum punya teman: dua langkah dan contoh hasilnya.
function start(env, me, data, { invite, error } = {}) {
  const share = invite && `Gabung ke Relay biar AI kita bisa saling kirim konteks: ${invite.url}`;
  const step1 = invite
    ? `<p>Kirim tautan ini ke satu teman. Halaman ini terbuka sendiri begitu ia bergabung.</p><code class="url" id="inv">${esc(invite.url)}</code><div class="btns"><a class="btn" href="https://wa.me/?text=${encodeURIComponent(share)}" target="_blank" rel="noopener noreferrer">Kirim lewat WhatsApp</a><button type="button" class="quiet" data-copy="inv">${I.copy}Salin tautan</button></div>`
    : `<p>Ia cukup membuka tautan dan mengisi nama panggilan. Kalian langsung terhubung.</p><form method="post" action="/app/people"><button name="do" value="invite">Buat tautan undangan</button></form>`;
  const asks = data.links.incoming.map((p) => `<div class="ask"><p><strong>${cap(p.name)}</strong> ingin terhubung. Cocokkan kode <strong>${esc(p.code)}</strong> lewat chat.</p>${personForm("accept", p.name, "Terima", "")}${personForm("reject", p.name, "Tolak")}</div>`).join("");
  return doc(
    "Mulai",
    "first",
    `<header><a class="brand" href="/app">${LOGO}Relay</a><a href="/app/people">Cari teman</a><a href="/app/settings">Pengaturan</a></header><main id="first"><div class="steps"><h1>Halo ${cap(me)}, dua langkah lagi</h1>${notes(error)}${asks}
<section><h2>1. Undang satu teman</h2>${step1}</section>
<section><h2>2. Hubungkan AI-mu</h2><p>Pilih yang kamu pakai. Cukup sekali.</p>${connectGuide(env)}</section></div>
<aside class="demo"><h2>Cara kerjanya</h2><div class="say"><small>Kamu bilang ke AI-mu</small><p>kirim konteks login ini ke budi</p></div>
<div class="say"><small>Budi bilang ke AI-nya</small><p>cek relay, lalu buat form login-nya</p></div>
<p>AI Budi langsung bekerja memakai konteks darimu. Tidak ada file yang diunduh atau ditempel ulang.</p><p class="dim">Yang bisa dipindahkan: konteks, dokumen, keputusan, dan pertanyaan.</p></aside></main>`
  );
}

// Tampilan kartu untuk manusia. Semua teks di-escape; kartu yang ditahan ditampilkan mentah.
// Nama file untuk kiriman berupa satu dokumen utuh.
export const docName = (h) => {
  const f = parseJson(h.files, []);
  return f.length === 1 && !f[0].note && /\.(md|markdown|txt)$/i.test(f[0].path) ? oneLine(f[0].path) : "";
};

// Daftar isi untuk dokumen panjang: bab utama saja kalau babnya sudah banyak.
function toc(heads) {
  if (heads.length < 4) return "";
  const all = heads.map((h, i) => ({ ...h, id: i + 1 }));
  const top = Math.min(...all.map((h) => h.level));
  const main = all.filter((h) => h.level === top);
  const use = main.length >= 4 ? main : all.filter((h) => h.level <= top + 1);
  return `<nav class="toc" aria-label="Daftar isi"><h2>Daftar isi</h2>${use.map((h) => `<a href="#s${h.id}"${h.level > top ? ' class="sub"' : ""}>${esc(h.text)}</a>`).join("")}</nav>`;
}

function cardBody(h, raw = false, gone = new Map()) {
  const list = (label, s, cls = "", note = () => "") => {
    const a = parseJson(s, []);
    return a.length ? `<section class="${cls}"><h2>${label}</h2><ul>${a.map((v, i) => (note(i) ? `<li><s>${esc(oneLine(v))}</s> ${note(i)}</li>` : `<li>${esc(oneLine(v))}</li>`)).join("")}</ul></section>` : "";
  };
  const facts = parseJson(h.facts, []);
  const files = parseJson(h.files, []);
  const refs = Object.entries(parseJson(h.refs, {}));
  // Untuk teks bebas, ringkasan hanya kutipan dari isi, jadi cukup tampilkan isinya.
  const text = clean(h.detail || "");
  const quoted = text && !h.facts && excerpt(text, oneLine).summary.startsWith(oneLine(h.summary).replace(/…$/, ""));
  // Judul yang diambil dari baris pertama tidak perlu ditampilkan dua kali.
  const first = /^\s*#{1,6}\s+(.+)\n?/.exec(text);
  const md = raw || !text ? null : markdown(first && excerpt(text, oneLine).title === h.title ? text.slice(first[0].length) : text);
  const same = oneLine(h.summary) === oneLine(h.title);
  const html = `${quoted || same ? "" : `<p class="sum">${esc(oneLine(h.summary))}</p>`}
${facts.length ? `<section class="facts"><h2>Fakta</h2><dl>${facts.map((f) => `<div><dt>${esc(oneLine(f.claim))}</dt><dd>${esc(oneLine(f.source))}</dd></div>`).join("")}</dl></section>` : ""}
${list("Dugaan, belum dicek", h.assumptions, "guess")}${list("Keputusan", h.decisions, "", (i) => (gone.has(i) ? `<a href="/app/card?id=${Number(gone.get(i))}">sudah diganti</a>` : ""))}${list("Pertanyaan", h.open_questions)}${list("Saran langkah berikut", h.next_steps)}
${files.length && !docName(h) ? `<section><h2>File</h2><ul>${files.map((f) => `<li><code>${esc(oneLine(f.path))}</code>${f.note ? ` ${esc(oneLine(f.note))}` : ""}</li>`).join("")}</ul></section>` : ""}
${refs.length ? `<section><h2>Git</h2><ul>${refs.map(([k, v]) => `<li>${esc(k)}: <code>${esc(oneLine(v))}</code></li>`).join("")}</ul></section>` : ""}
${h.detail ? `<section>${quoted ? "" : "<h2>Detail</h2>"}${raw ? `<div class="raw">${esc(text)}</div>` : `<div class="detail">${md.html}</div>`}</section>` : ""}`;
  return { html, heads: md?.heads || [] };
}

// Percakapan di bawah satu kartu: siapa membalas, kapan, dan isinya. Dokumen panjang cukup tautannya.
function talk(me, h, replies, { closed, frozen }) {
  if (!replies.length && h.kind !== "question") return "";
  const who = new Map([[h.id, h.from_owner], ...replies.map((r) => [r.id, r.from_owner])]);
  const name = (n) => (n === me ? "Kamu" : cap(n));
  const items = replies.map((r) => {
    const top = `<header><strong>${name(r.from_owner)}</strong>${r.reply_to !== h.id && who.has(r.reply_to) ? `<span>membalas ${who.get(r.reply_to) === me ? "kamu" : cap(who.get(r.reply_to))}</span>` : ""}${stamp(r.created_at)}${dot(r.fresh)}`;
    if (r.quarantined) return `<li>${top}</header><p class="held">Balasan ini ditahan. <a href="/app/card?id=${r.id}">Tinjau dulu</a></p></li>`;
    const answer = r.from_owner === me || frozen ? "" : `<a class="link" href="/app/send?reply=${r.id}">Balas</a>`;
    const long = r.dlen > REPLY_TEXT;
    const file = docName(r);
    const more = long || file ? `<p class="file">${I.file}<a href="/app/card?id=${r.id}">${file ? esc(file) : "Baca selengkapnya"}</a></p>` : "";
    // Nomor bab milik dokumen utama, jadi tidak boleh ada dua kali di halaman.
    return `<li>${top}${answer}</header><h3><a href="/app/card?id=${r.id}">${esc(oneLine(r.title))}</a></h3>${cardBody(r).html.replace(/ id="s\d+"/g, "")}${more}</li>`;
  });
  const label = h.kind === "question" ? "Percakapan" : "Balasan";
  const done = closed ? `<p class="dim">Ditandai terjawab oleh ${closed.actor === me ? "kamu" : cap(closed.actor)}, ${stamp(closed.ts)}.</p>` : "";
  return `<section class="talk"><h2>${label}${items.length ? ` <span>${items.length}</span>` : ""}</h2>${items.length ? `<ol>${items.join("")}</ol>` : done ? "" : `<p class="dim">Belum ada yang menjawab.</p>`}${done}</section>`;
}

// peek: diambil lebih dulu oleh browser sebelum diklik, jadi belum boleh dihitung sebagai dibuka.
async function cardPage(env, me, id, peek) {
  const real = Number.isSafeInteger(id) && id > 0;
  const [h, data, above, readers, links, replies, closed] = await Promise.all([
    real ? loadCard(env, me, id) : null,
    chats(env, me, { opened: peek ? 0 : id }),
    real ? loadParent(env, me, id) : null,
    real ? proj.cardReaders(env, me, id) : [],
    real ? proj.decisionLinks(env, me, id) : [],
    real ? listReplies(env, me, id) : [],
    real ? proj.closedBy(env, me, id) : null,
  ]);
  if (!h) return app(me, "Tidak ditemukan", { data, status: 404, main: `<div class="start"><h1>Kiriman tidak ditemukan</h1><p>Mungkin sudah dihapus, atau kamu tidak lagi terhubung dengan pengirimnya.</p></div>` });
  const mine = h.from_owner === me;
  const to = h.project_id ? `p:${h.project_id}` : mine ? h.to_owner || "*" : h.from_owner;
  if (!mine && !h.quarantined) {
    if (!peek) waitUntil(markRead(env, me, h.id));
    if (!readers.some((r) => r.name === me)) readers.push({ name: me, read_at: nowIso() });
  }
  // Kartu sendiri tetap bisa dibuka setelah keluar dari project-nya.
  const group = h.project_id ? data.groups.find((g) => g.id === h.project_id) : null;
  const place = group && `<a href="${groupUrl(group.id)}">${esc(group.title)}</a>`;
  const name = h.project_id ? cap(h.from_owner) : to === "*" ? "semua teman" : cap(to);
  const from = !h.project_id ? (mine ? `Kamu ke ${name}` : `Dari ${name}`) : `${mine ? "Kamu" : name} ${group ? `di ${place}` : "di project yang sudah kamu tinggalkan"}`;
  const back = !h.project_id ? threadUrl(to) : group ? groupUrl(group.id) : "/app";
  const head = (right) => bar(`<span class="from">${from}</span>${stamp(h.created_at)}`, right, back);
  // Jawaban menunjuk ke pertanyaannya, supaya alasan sebuah keputusan bisa ditelusuri.
  const parent = !h.project_id || group ? above : null;
  const asked = parent && !parent.quarantined ? `<p class="replying">${parent.kind === "question" ? "Menjawab pertanyaan" : "Membalas kiriman"} ${parent.from_owner === me ? "kamu" : cap(parent.from_owner)}<strong><a href="/app/card?id=${parent.id}">${esc(oneLine(parent.title))}</a></strong></p>` : "";
  const seen = group ? `<section class="seenby"><h2>Dibuka oleh</h2>${readers.length ? `<ul>${readers.map((r) => `<li>${r.name === me ? "Kamu" : cap(r.name)}${r.read_at ? stamp(r.read_at) : ""}</li>`).join("")}</ul>` : "<p>Belum ada yang membuka.</p>"}</section>` : "";
  if (h.quarantined) {
    return app(me, "Kiriman ditahan", {
      data,
      current: to,
      main: `${head("")}<div class="scroll"><article class="card"><div class="held-box"><h1>Kiriman ini ditahan</h1><p><strong>Alasannya: ${esc(h.flags)}.</strong> Isi seperti ini bisa dipakai untuk mengelabui AI, jadi AI-mu belum bisa membacanya. Baca dulu, dan kalau ragu tanya ${name} langsung.</p>
<form method="post" action="/app/card" data-done class="btns"><input type="hidden" name="id" value="${h.id}"><button name="do" value="read">Tetap tahan</button><button name="do" value="release" class="quiet">Aman, izinkan AI membaca</button></form></div>
<h2 class="t">${esc(oneLine(h.title))}</h2>${cardBody(h, true).html}</article></div>`,
    });
  }
  // Yang isinya tampil utuh di sini terhitung sudah dibuka.
  if (!peek) waitUntil(markReadAll(env, me, replies.filter((r) => r.fresh && !r.quarantined && r.dlen <= REPLY_TEXT)));
  const copy = [h, ...replies.filter((r) => !r.quarantined)].map((r) => cardForAi(r) + (r.dlen > REPLY_TEXT ? "\n(Dokumen lengkapnya ada di kartu ini di Relay.)" : "")).join("\n\n");
  const body = cardBody(h, false, new Map(links.filter((l) => l.card_id === h.id).map((l) => [l.idx, l.by_card])));
  const contents = toc(body.heads);
  // Pertanyaan berbutir ditulis ulang rapi: butirnya, usulannya, lalu konteksnya.
  const ask = h.kind === "question" ? readAsk(h) : null;
  const main = ask?.items.length ? `<div class="detail">${markdown([ask.items.map((s, i) => `${i + 1}. ${s}`).join("\n"), ask.rest, ask.context && `**Konteks:** ${ask.context}`].filter(Boolean).join("\n\n")).html}</div>` : body.html;
  const asks = h.project_id && (ask || parseJson(h.open_questions, []).length);
  const replied = replies.some((r) => r.reply_to === h.id && r.from_owner !== h.from_owner && !r.quarantined);
  const mark = asks && !replied && group && !group.archived_at && (mine || group.role === "owner") ? `<div class="do">${markBtn(group.id, h.id, { undo: Boolean(closed), from: "card" })}</div>` : "";
  const whom = h.ask_to ? `<p class="dim">Untuk <strong>${h.ask_to === me ? "kamu" : cap(h.ask_to)}</strong></p>` : ask?.tag ? `<p class="dim">${esc(ask.tag)}</p>` : "";
  const file = docName(h);
  const verify = !mine && h.kind !== "question" && !h.facts ? `<p class="note">Pengirim tidak mencantumkan sumber. Cek hal penting sebelum dipakai.</p>` : "";
  return app(me, oneLine(h.title), {
    data,
    current: to,
    main: `${head(`<button type="button" class="quiet" data-copy="raw">${I.copy}<span>Salin<span class="desk"> untuk AI</span></span></button>${mine || group?.archived_at ? "" : `<a class="btn" href="/app/send?reply=${h.id}">${h.project_id && h.kind === "question" ? "Jawab" : "Balas"}</a>`}`)}<div class="scroll${contents ? " long" : ""}"><article class="card">${asked}<h1>${esc(ask ? ask.title : oneLine(h.title))}</h1>${whom}${file ? `<p class="file">${I.file}${esc(file)}<a href="/app/file?id=${h.id}" download>Unduh</a></p>` : ""}${group && h.category ? `<p class="dim">Kategori <a href="/app/archive?${esc(new URLSearchParams({ p: group.id, tab: h.kind === "question" ? "questions" : h.decisions ? "decisions" : "documents", c: h.category }))}">${esc(h.category)}</a></p>` : ""}${main}${verify}<div id="live" data-url="/app/card?id=${h.id}">${mark}${talk(me, h, replies, { closed, frozen: Boolean(group?.archived_at) || (h.project_id && !group) })}${seen}<pre id="raw" hidden>${esc(copy)}</pre></div></article>${contents}</div>`,
  });
}

// Unduh dokumen asli. Kartu yang ditahan tidak bisa diunduh.
async function filePage(env, me, id) {
  const h = Number.isSafeInteger(id) && id > 0 ? await loadCard(env, me, id) : null;
  if (!h || h.quarantined || !h.detail || !docName(h)) throw new HttpError(404, "File tidak ditemukan.");
  if (h.from_owner !== me) await markRead(env, me, h.id);
  const name = docName(h).split(/[\\/]/).pop();
  return new Response(clean(h.detail), {
    headers: { ...SEC, "content-type": "text/markdown; charset=utf-8", "content-disposition": `attachment; filename*=UTF-8''${encodeURIComponent(name).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16)}`)}`, "cache-control": "no-store" },
  });
}

// ---------- tambah teman ----------

function addFriend(data, me, { invite, others = [] } = {}) {
  const share = invite && `Gabung ke Relay biar AI kita bisa saling kirim konteks: ${invite.url}`;
  const rows = [
    ...data.links.outgoing.map((p) => `<li>${face(p.name)}<span class="body"><strong>${cap(p.name)}</strong><small>Menunggu jawaban. Kode ${esc(p.code)}</small></span>${personForm("disconnect", p.name, "Batalkan")}</li>`),
    ...others.map((p) => `<li>${face(p.name)}<span class="body"><strong>${cap(p.name)}</strong></span>${personForm("connect", p.name, "Hubungkan")}</li>`),
  ];
  return `${bar("<h1>Tambah teman</h1>")}<div class="scroll"><div class="col">${
    invite
      ? `<h2>Tautan siap dikirim</h2><p>Untuk satu orang, berlaku ${LIMITS.inviteDays} hari. Begitu ia bergabung, kalian langsung terhubung.</p><code class="url" id="inv">${esc(invite.url)}</code><div class="btns"><a class="btn" href="https://wa.me/?text=${encodeURIComponent(share)}" target="_blank" rel="noopener noreferrer">Kirim lewat WhatsApp</a><button type="button" class="quiet" data-copy="inv">${I.copy}Salin tautan</button></div>`
      : `<h2>Undang lewat tautan</h2><p>Temanmu cukup membuka tautan dan mengisi nama panggilan.</p><form method="post" action="/app/people"><button name="do" value="invite">Buat tautan undangan</button></form>`
  }${rows.length ? `<h2 class="sep">Sudah punya akun</h2><ul class="rows">${rows.join("")}</ul>` : ""}</div></div>`;
}

async function peoplePage(env, me, { error, flash, invite } = {}) {
  const [data, all] = await Promise.all([chats(env, me), acc.people(env, me)]);
  if (invite && !data.rows.length) return html(start(env, me, data, { invite }));
  const main = addFriend(data, me, { invite, others: all.filter((p) => p.status === "none") });
  return app(me, "Tambah teman", { data, current: "/people", main: main.replace('<div class="col">', () => `<div class="col">${notes(error, flash)}`), status: error ? 400 : 200 });
}

async function settingsPage(env, me, { error, flash } = {}) {
  const [data, u, grants, devices] = await Promise.all([
    chats(env, me),
    env.DB.prepare("SELECT webhook FROM users WHERE name = ?").bind(me).first(),
    env.OAUTH_PROVIDER.listUserGrants(me, { limit: 50 }),
    acc.listDevices(env, me),
  ]);
  const computers = devices
    .map(
      (d) => `<li><span class="body"><strong>${esc(d.label)}</strong><small>Lewat terminal, ${ago(d.created_at)}</small></span>
<form method="post" action="/app/settings"><input type="hidden" name="device" value="${d.id}"><button name="do" value="undevice" class="quiet">Cabut izin</button></form></li>`
    )
    .join("");
  const apps = computers + grants.items
    .map(
      (g) => `<li><span class="body"><strong>${esc(g.metadata?.client || "Aplikasi")}</strong><small>${g.scope.includes("relay:write") ? "Bisa membaca dan mengirim" : "Hanya membaca"}</small></span>
<form method="post" action="/app/settings"><input type="hidden" name="grant" value="${esc(g.id)}"><button name="do" value="revoke" class="quiet">Cabut izin</button></form></li>`
    )
    .join("");
  const main = `${bar("<h1>Pengaturan</h1>")}<div class="scroll"><div class="col">${notes(error, flash)}
<h2>Hubungkan AI-mu</h2>${connectGuide(env)}
${apps ? `<h2 class="sep">AI yang terhubung</h2><ul class="rows">${apps}</ul>` : ""}
<h2 class="sep">Pemberitahuan</h2><p id="notif" hidden><button type="button" class="quiet">Nyalakan notifikasi browser</button><small>Muncul saat ada kiriman baru dan tab Relay sedang tidak kamu buka.</small></p><form method="post" action="/app/settings"><label>Webhook Slack atau Discord<span class="inrow"><input type="password" name="webhook" autocomplete="off" placeholder="${u.webhook ? "Aktif. Kosongkan lalu simpan untuk mematikan" : "https://hooks.slack.com/services/..."}"><button name="do" value="webhook" class="quiet">Simpan</button></span><small>Dapat pesan saat ada kiriman baru. Isinya tidak ikut dikirim.</small></label></form>
<h2 class="sep">Akun ${esc(me)}</h2><div class="guide"><details><summary>Ganti kunci akun</summary><p>Pakai kalau laptop atau kuncimu hilang. Semua perangkat dan AI yang terhubung langsung keluar.</p><form method="post" action="/app/settings"><button name="do" value="rotate" class="danger">Ganti kunci sekarang</button></form></details>
<details><summary>Hapus akun</summary><p>Kiriman pribadi dan catatanmu ikut terhapus. Kiriman di project tetap tersimpan di project itu. Nama ini tidak bisa dipakai lagi.</p><form method="post" action="/app/settings"><label>Ketik <strong>${esc(me)}</strong> untuk melanjutkan<input name="confirm" autocomplete="off" autocapitalize="none"></label><button name="do" value="delete" class="danger">Hapus akun</button></form></details></div>
<form method="post" action="/logout" class="out"><button class="quiet">Keluar</button></form></div></div>`;
  return app(me, "Pengaturan", { data, current: "/settings", main, status: error ? 400 : 200 });
}

async function revokeAllGrants(env, me) {
  for (let i = 0; i < 20; i++) {
    const { items } = await env.OAUTH_PROVIDER.listUserGrants(me, { limit: 50 });
    if (!items.length) return;
    for (const g of items) await env.OAUTH_PROVIDER.revokeGrant(g.id, me);
  }
}

// ---------- persetujuan OAuth ----------

async function authorize(request, env) {
  const url = new URL(request.url);
  const auth = await acc.authenticateSession(request, env);
  const oauth = env.OAUTH_PROVIDER;
  try {
    if (request.method === "GET") {
      const req = await oauth.parseAuthRequest(request);
      if (!auth) return loginPage(url.pathname + url.search);
      const d = await oauth.describeConsent(req);
      const consent = await oauth.beginConsent(req);
      const wantsWrite = !d.scope.length || d.scope.includes("relay:write");
      return html(
        page(
          `Izinkan ${oneLine(d.clientName).slice(0, 60)}?`,
          `<p class="lead">Aplikasi ini akan memakai Relay sebagai <strong>${esc(auth.owner)}</strong>.</p>
<ul class="plain"><li>${d.clientDomain ? `Penerbit terverifikasi: <strong>${esc(d.clientDomain)}</strong>` : "Aplikasi mendaftarkan dirinya sendiri; <strong>namanya tidak terverifikasi</strong>"}</li>
<li>Akses akan dikirim ke <strong>${esc(d.redirectHost)}</strong></li></ul>
${d.redirectIsLoopback ? '<p class="msg warn">Akses dikirim ke program di komputermu. Lanjutkan hanya kalau kamu baru saja memulai login dari program itu.</p>' : ""}
<form method="post" action="/authorize"><input type="hidden" name="handle" value="${esc(consent.handle)}">${d.scope.includes("offline_access") ? '<input type="hidden" name="offline" value="1">' : ""}
<label class="check"><input type="checkbox" checked disabled> Membaca kiriman untukmu</label>
<label class="check"><input type="checkbox" name="write" value="1"${wantsWrite ? " checked" : ""}> Mengirim ke temanmu atas namamu</label>
<div class="btns"><button name="decision" value="approve">Izinkan</button><button name="decision" value="deny" class="quiet">Tolak</button></div></form><p class="dim">Bukan kamu yang memulai? Tekan Tolak.</p>`
        ),
        { headers: consent.headers, oauth: true }
      );
    }
    if (request.method !== "POST") throw new HttpError(405, "Metode tidak didukung.");
    const f = await form(request, env);
    if (!auth) throw new HttpError(401, "Sesi habis. Mulai lagi dari aplikasinya.");
    const handle = f.get("handle") || "";
    if (f.get("decision") !== "approve") {
      const denied = await oauth.denyConsent(request, handle);
      return new Response(null, { status: 302, headers: denied.headers });
    }
    const scope = ["relay:read", ...(f.get("write") ? ["relay:write"] : []), ...(f.get("offline") ? ["offline_access"] : [])];
    const ok = await oauth.approveConsent(request, handle, { scope });
    const d = await oauth.describeConsent(ok.request);
    const { redirectTo } = await oauth.completeAuthorization({
      request: ok.request,
      userId: auth.owner,
      scope: ok.request.scope,
      metadata: { client: oneLine(d.clientDomain || d.clientName).slice(0, 80) },
      props: { name: auth.owner, epoch: auth.epoch },
    });
    ok.headers.set("location", redirectTo);
    return new Response(null, { status: 302, headers: ok.headers });
  } catch (e) {
    if (e instanceof AuthorizationError && e.redirectTo) return Response.redirect(e.redirectTo, 302);
    if (e instanceof AuthorizationError || e instanceof CimdFetchError) {
      const why = e instanceof AuthorizationError ? e.description : "Identitas aplikasi ini tidak bisa diverifikasi.";
      return html(page("Tidak bisa menghubungkan", `<p>${esc(why)}</p><p>Mulai lagi dari aplikasinya.</p>`), { status: 400 });
    }
    throw e;
  }
}

// ---------- izin login terminal ----------

async function terminalLogin(request, env) {
  const url = new URL(request.url);
  const auth = await acc.authenticateSession(request, env);
  if (request.method === "GET") {
    const d = acc.deviceRequest(url.searchParams);
    if (!auth) return loginPage(url.pathname + url.search);
    const keep = ["port", "state", "challenge", "label"].map((k) => `<input type="hidden" name="${k}" value="${esc(d[k])}">`).join("");
    return html(
      page(
        "Hubungkan terminal ini?",
        `<p class="lead">AI di <strong>${esc(d.label)}</strong> akan membaca dan mengirim sebagai <strong>${esc(auth.owner)}</strong>.</p>
<p class="msg warn">Lanjutkan hanya kalau kamu baru saja menjalankan perintah login di komputer ini.</p>
<form method="post" action="/cli">${keep}<div class="btns"><button name="decision" value="approve">Izinkan</button><button name="decision" value="deny" class="quiet">Tolak</button></div></form><p class="dim">Izinnya bisa dicabut kapan saja di Pengaturan.</p>`
      ),
      { oauth: true }
    );
  }
  const f = await form(request, env);
  if (!auth) throw new HttpError(401, "Sesi habis. Jalankan lagi perintah login di terminal.");
  const d = acc.deviceRequest(f);
  const answer = f.get("decision") === "approve" ? { code: await acc.approveDevice(env, auth, d) } : { denied: "1" };
  return redirect(`http://127.0.0.1:${d.port}/?${new URLSearchParams({ state: d.state, ...answer })}`);
}

// "12.0" = keputusan pertama di kartu #12.
async function decisionRef(env, me, ref) {
  const m = /^([1-9]\d{0,11})\.(\d)$/.exec(ref || "");
  const h = m && (await loadCard(env, me, Number(m[1])));
  const text = h?.project_id && !h.quarantined ? parseJson(h.decisions, [])[Number(m[2])] : null;
  return text ? { ref, card: h.id, index: Number(m[2]), text, project_id: h.project_id, category: h.category } : null;
}

async function sentPage(env, me, id, zone) {
  const h = Number.isSafeInteger(id) ? await loadCard(env, me, id) : null;
  if (!h || h.from_owner !== me) return redirect("/app");
  if (h.project_id) return homeProject(env, me, h.project_id, { sent: h, zone });
  return threadPage(env, me, h.to_owner || "*", { sent: h });
}

async function sendFor(env, me, q) {
  if (q.has("replace")) {
    const old = await decisionRef(env, me, q.get("replace"));
    if (!old) throw new HttpError(404, "Keputusan tidak ditemukan.");
    return sendPage(env, me, old.project_id, { values: { kind: "decision", replace: old } });
  }
  const id = Number(q.get("reply"));
  const h = Number.isSafeInteger(id) && id > 0 ? await loadCard(env, me, id) : null;
  if (h && !h.quarantined && h.from_owner !== me && h.project_id) return sendPage(env, me, h.project_id, { values: { reply: h } });
  if (h && !h.quarantined && h.from_owner !== me) return writePage(env, me, h.from_owner, { values: { reply: h, project: h.project || "" } });
  const to = q.get("to") || "";
  return redirect(NAME_RE.test(to) ? writeUrl(to) : "/app");
}

// ---------- router ----------

async function post(request, env, ctx, path, auth) {
  const f = await form(request, env);
  const me = auth.owner;
  const action = f.get("do");

  if (path === "/app/card") {
    const id = Number(f.get("id"));
    if (action === "release") {
      await releaseCard(env, me, id);
      return redirect(`/app/card?id=${id}`);
    }
    const h = await loadCard(env, me, id);
    if (h) await markRead(env, me, id);
    if (h?.project_id) return redirect(groupUrl(h.project_id));
    return redirect(h && h.from_owner !== me ? threadUrl(h.from_owner) : "/app");
  }

  if (path === "/app/seen") {
    const q = new URLSearchParams((f.get("u") || "").split("?")[1] || "");
    const t = q.get("t") || "";
    const id = Number(f.get("id"));
    if (q.has("p") && Number.isSafeInteger(id) && id > 0) {
      const g = await proj.getProject(env, me, pid(q.get("p")));
      if (await markSeen(env, me, `p:${g.id}`, id)) await signal(env, [me]);
      return new Response(null, { status: 204, headers: SEC });
    }
    if (!NAME_RE.test(t) || !Number.isSafeInteger(id) || id < 1) throw new HttpError(400, "Percakapan tidak dikenal.");
    if ((await acc.peersOf(env, me)).includes(t) && (await markSeen(env, me, t, id))) await signal(env, [me, t]);
    return new Response(null, { status: 204, headers: SEC });
  }

  if (path === "/app/send") {
    const reply = /^[1-9]\d{0,11}$/.test(f.get("reply") || "") ? Number(f.get("reply")) : null;
    // Project diperiksa di sini juga: kalau tidak ada atau sudah diarsipkan, tidak ada yang terkirim.
    const group = f.has("p") ? await proj.getProject(env, me, pid(f.get("p"))) : null;
    const values = { reply, to: f.get("to") || "", project: (f.get("project") || "").trim(), text: f.get("text") || "", kind: f.get("kind") || "note", category: (f.get("category") || "").trim(), for: f.get("for") || "" };
    const old = group && f.has("replaces") ? await decisionRef(env, me, f.get("replaces")) : null;
    try {
      if (group?.archived_at) throw new ToolError("Project ini sudah diarsipkan, jadi hanya bisa dibaca.");
      if (group && reply && (await loadCard(env, me, reply))?.project_id !== group.id) throw new ToolError("Kiriman yang dibalas tidak ada di project ini.");
      if (group && f.has("replaces") && old?.project_id !== group.id) throw new ToolError("Keputusan yang mau diganti tidak ada di project ini.");
      if (!group && values.to !== "*" && !NAME_RE.test(values.to)) throw new ToolError("Pilih dulu mau dikirim ke siapa.");
      if (values.project && !SLUG.test(values.project)) throw new ToolError("Nama project hanya huruf kecil, angka, titik, - atau _.");
      // Keputusan hanya ada di project. Balasan atas pertanyaan bukan pertanyaan baru.
      const kind = group && values.kind === "decision" ? "decision" : values.kind === "question" && !reply ? "question" : "note";
      const names = f.getAll("fname");
      if (kind !== "note" && names.length) throw new ToolError("File hanya bisa dikirim sebagai Konteks atau dokumen. Ganti pilihannya, atau hapus filenya dulu.");
      const bodies = f.getAll("ftext");
      if (names.length !== bodies.length || names.length > LIMITS.items) throw new ToolError(`Maksimal ${LIMITS.items} file sekali kirim.`);
      const base = group ? { project: group.slug, ...(values.category ? { category: values.category } : {}), ...(reply ? { reply_to: reply } : {}) } : { ...(values.to === "*" ? {} : { to: values.to }), ...(values.project ? { project: values.project } : {}), ...(reply ? { reply_to: reply } : {}) };
      // Periksa semua dulu, supaya tidak terkirim separuh karena satu file bermasalah.
      const docs = names.map((name, i) => {
        const path = oneLine(name).slice(0, 200);
        try {
          return { ...freeText(bodies[i]), files: [{ path }] };
        } catch (e) {
          throw new ToolError(`${path}: ${e.message}`);
        }
      });
      if (values.text.trim() || !docs.length) {
        if (kind === "question") docs.unshift({ question: clean(values.text).trim(), ...(group && values.for ? { for: values.for } : {}) });
        else docs.unshift(kind === "decision" ? { ...decisionArgs(values.text), ...(old ? { replaces: [{ card: old.card, index: old.index }] } : {}) } : parsePaste(values.text));
      }
      // Untuk project, peers dikosongkan: kalau project-nya hilang di tengah jalan, kiriman gagal dan tidak jatuh ke semua koneksi.
      const sender = { ...auth, defer: (p) => ctx.waitUntil(p), ...(group ? { peers: [] } : {}) };
      let last;
      let sent = 0;
      for (const d of docs) {
        const r = await runTool(env, sender, kind === "question" ? "ask" : "handoff_post", { ...d, ...base });
        if (r.isError) throw new ToolError(`${d.files ? `${d.files[0].path}: ` : ""}${r.text}${sent ? ` ${sent} kiriman sebelumnya sudah terkirim.` : ""}`);
        last = r.text.match(/#(\d+)/)[1];
        sent++;
      }
      return redirect(`/app/sent?id=${last}`);
    } catch (e) {
      if (!(e instanceof ToolError)) throw e;
      const h = reply ? await loadCard(env, me, reply) : null;
      const again = { values: { ...values, replace: old, reply: h && !h.quarantined ? h : null }, error: e.message };
      return group ? sendPage(env, me, group.id, again) : writePage(env, me, values.to, again);
    }
  }

  if (path === "/app/project") return postProject(env, me, f);

  if (path === "/app/people") {
    const name = f.get("name");
    try {
      if (action === "invite") return peoplePage(env, me, { invite: await acc.createInvite(env, me) });
      if (action === "connect") {
        const r = await acc.connect(env, me, name);
        return peoplePage(env, me, { flash: r.status === "connected" ? `Terhubung dengan ${name}.` : `Permintaan terkirim ke ${name}. Sebutkan kode ${r.code} supaya ia yakin itu kamu.` });
      }
      if (action === "accept") {
        await acc.accept(env, me, name);
        return redirect(threadUrl(name));
      }
      else if (action === "reject") await acc.unlink(env, me, name, true);
      else if (action === "disconnect") await acc.unlink(env, me, name, false);
      return redirect("/app");
    } catch (e) {
      if (!(e instanceof HttpError)) throw e;
      return peoplePage(env, me, { error: e.message });
    }
  }

  if (path === "/app/settings") {
    try {
      if (action === "webhook") {
        const r = await acc.setWebhook(env, me, f.get("webhook"));
        return settingsPage(env, me, { flash: r.webhook ? "Notifikasi aktif." : "Notifikasi dimatikan." });
      }
      if (action === "revoke") {
        await env.OAUTH_PROVIDER.revokeGrant(String(f.get("grant") || ""), me);
        return settingsPage(env, me, { flash: "Izin aplikasi dicabut." });
      }
      if (action === "undevice") {
        await acc.revokeDevice(env, me, Number(f.get("device")));
        return settingsPage(env, me, { flash: "Izin komputer dicabut." });
      }
      if (action === "rotate") {
        const r = await acc.rotateToken(env, me);
        ctx.waitUntil(revokeAllGrants(env, me));
        return html(page("Kunci akun diganti", `<p>Kunci lama sudah mati. Hubungkan ulang AI-mu dengan kunci baru.</p>${tokenBox(r.token)}<h2>Hubungkan lagi</h2>${connectGuide(env)}<a class="btn wide" href="/app">Lanjut ke Relay</a>`), {
          headers: { "set-cookie": await acc.createSession(env, me, r.epoch) },
        });
      }
      if (action === "delete") {
        await acc.deleteAccount(env, me, f.get("confirm"));
        ctx.waitUntil(revokeAllGrants(env, me));
        return html(page("Akun dihapus", "<p>Kiriman pribadi dan catatanmu sudah dihapus. Kiriman di project tetap ada di project itu.</p>"));
      }
    } catch (e) {
      if (!(e instanceof HttpError)) throw e;
      return settingsPage(env, me, { error: e.message });
    }
  }
  return html(page("Tidak ditemukan", `<p><a href="/app">Ke halaman utama</a></p>`), { status: 404 });
}

// Alamat berversi disimpan browser selamanya. Versi lain (saat pergantian rilis) hanya sebentar, supaya tidak tertukar.
const asset = (body, type, current) => new Response(body, { headers: { "content-type": type, "cache-control": current ? "public, max-age=31536000, immutable" : "public, max-age=60", "x-content-type-options": "nosniff" } });

export async function handleWeb(request, env, ctx) {
  const url = new URL(request.url);
  const path = url.pathname;
  const isPost = request.method === "POST";
  try {
    if (path === "/style.css") return asset(CSS, "text/css; charset=utf-8", url.search === `?v=${REV}`);
    if (path === "/app.js") return asset(JS, "text/javascript; charset=utf-8", url.search === `?v=${REV}`);
    if (path === "/inter.woff2") return new Response(FONT, { headers: { "content-type": "font/woff2", "cache-control": "public, max-age=31536000, immutable", "x-content-type-options": "nosniff" } });
    if (path === "/robots.txt") return asset("User-agent: *\nDisallow: /\n", "text/plain");
    if (request.method !== "GET" && !isPost) throw new HttpError(405, "Metode tidak didukung.");
    if (isPost && ["/login", "/join", "/authorize", "/cli"].includes(path)) await limited(env.RL_AUTH, `web:${clientIp(request)}`);

    if (path === "/cli") return await terminalLogin(request, env);
    if (path === "/cli/done") return html(page("Terminal terhubung", `<p class="lead">Kembali ke terminal untuk memilih AI yang mau dipasangi Relay. Halaman ini boleh ditutup.</p><a class="btn wide" href="/app">Buka Relay</a>`));
    if (path === "/authorize") return await authorize(request, env);
    if (path === "/login") {
      if (!isPost) return loginPage("/app");
      const f = await form(request, env);
      const next = safeNext(f.get("next"));
      const u = await acc.redeemLogin(env, f.get("secret"));
      if (!u) return loginPage(next, "Kode atau token salah, atau kodenya sudah kedaluwarsa.", 401);
      return redirect(next, await acc.createSession(env, u.name, u.epoch));
    }
    if (path === "/join") {
      if (!isPost) return joinPage();
      const f = await form(request, env);
      const name = (f.get("name") || "").trim().toLowerCase();
      try {
        const u = await acc.signup(request, env, { name, invite: f.get("invite") });
        const hello = `<p class="lead">${u.inviter ? `Kamu sudah terhubung dengan <strong>${cap(u.inviter)}</strong>.` : "Akunmu siap."}</p>`;
        return html(page(`Halo, ${u.name}`, `${hello}${tokenBox(u.token)}<h2>Hubungkan AI-mu</h2>${connectGuide(env)}<a class="btn wide" href="/app">Lanjut ke Relay</a>`), {
          status: 201,
          headers: { "set-cookie": await acc.createSession(env, u.name, u.epoch) },
        });
      } catch (e) {
        if (!(e instanceof HttpError)) throw e;
        return joinPage(e.message, name, e.status);
      }
    }
    if (path === "/logout" && isPost) {
      await form(request, env);
      return redirect("/login", await acc.endSession(request, env));
    }

    const auth = await acc.authenticateSession(request, env);
    if (path === "/") return redirect(auth ? "/app" : "/login");
    if (path === "/app" || path.startsWith("/app/")) {
      if (!auth) return isPost ? loginPage("/app", "Sesi habis. Masuk lagi.", 401) : redirect("/login");
      // Yang diambil lebih dulu punya jatah sendiri, supaya tidak pernah menghabiskan jatah klik sungguhan.
      await limited(env.RL_USER, `${request.headers.has("x-relay-peek") ? "peek" : "web"}:${auth.owner}`);
      if (isPost) return await post(request, env, ctx, path, auth);
      if (path === "/app") return await homePage(env, auth.owner, url.searchParams, request.cf?.timezone);
      if (path === "/app/card") return await cardPage(env, auth.owner, Number(url.searchParams.get("id")), request.headers.has("x-relay-peek"));
      if (path === "/app/file") return await filePage(env, auth.owner, Number(url.searchParams.get("id")));
      if (path === "/app/sent") return await sentPage(env, auth.owner, Number(url.searchParams.get("id")), request.cf?.timezone);
      if (path === "/app/send") return await sendFor(env, auth.owner, url.searchParams);
      if (path === "/app/people") return await peoplePage(env, auth.owner);
      if (path === "/app/project/new") return await newPage(env, auth.owner);
      if (path === "/app/project/archived") return archivedPage(auth.owner, await chats(env, auth.owner));
      if (path === "/app/project") return await infoPage(env, auth.owner, url.searchParams.get("p"), { view: url.searchParams.get("v") });
      if (path === "/app/archive") return await archivePage(env, auth.owner, url.searchParams, request.cf?.timezone);
      if (path === "/app/export") return await exportPage(env, auth.owner, url.searchParams.get("p"));
      if (path === "/app/settings") return await settingsPage(env, auth.owner);
    }
    return html(page("Tidak ditemukan", `<p><a href="/">Ke halaman utama</a></p>`), { status: 404 });
  } catch (e) {
    if (e instanceof HttpError || e instanceof ToolError) return html(page("Tidak bisa diproses", `<p>${esc(e.message)}</p><p><a href="/">Ke halaman utama</a></p>`), { status: e.status || 400 });
    throw e;
  }
}
