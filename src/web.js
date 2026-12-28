// Halaman web. HTML dirender di server, semua teks di-escape, tanpa inline script.

import { AuthorizationError, CimdFetchError } from "@cloudflare/workers-oauth-provider";
import { HttpError, LIMITS, NAME_RE, SETUP_CMD, SLUG, ToolError, ago, clientIp, limited, parseJson, readLimited } from "./lib.js";
import * as acc from "./accounts.js";
import { cardForAi, listCards, listSent, loadCard, markRead, releaseCard, runTool } from "./tools.js";
import { clean, oneLine } from "./safety.js";
import { CSS, JS } from "./assets.js";

const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const SEC = {
  "x-content-type-options": "nosniff",
  // Bukan no-referrer: itu membuat browser mengirim "Origin: null" dan form sendiri ikut ditolak.
  "referrer-policy": "same-origin",
  "x-frame-options": "DENY",
  "strict-transport-security": "max-age=31536000",
  "cross-origin-opener-policy": "same-origin",
  "permissions-policy": "camera=(), microphone=(), geolocation=()",
};
const csp = (formAction) => `default-src 'none'; style-src 'self'; script-src 'self'; img-src 'self' data:; base-uri 'none'; frame-ancestors 'none'${formAction ? "; form-action 'self'" : ""}`;

function html(body, { status = 200, headers, oauth = false } = {}) {
  const h = new Headers(headers);
  for (const [k, v] of Object.entries(SEC)) h.set(k, v);
  // Halaman izin OAuth berakhir dengan redirect ke aplikasi lain, yang akan diblokir oleh form-action.
  h.set("content-security-policy", csp(!oauth));
  h.set("content-type", "text/html; charset=utf-8");
  h.set("cache-control", "no-store");
  return new Response(body, { status, headers: h });
}

const redirect = (to, cookie) => new Response(null, { status: 303, headers: { location: to, "cache-control": "no-store", ...(cookie ? { "set-cookie": cookie } : {}) } });

const icon = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const I = {
  inbox: icon("M4 13l3-8h10l3 8v6H4zM4 13h5l1 3h4l1-3h5"),
  send: icon("M4 12l16-8-6 16-3-7z"),
  people: icon("M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2.5 20c0-4 3-6 6.500-6s6.500 2 6.500 6M16 4.500a3.500 3.500 0 010 6.500M18 14.500c2.300.800 3.500 2.700 3.500 5.500"),
  settings: icon("M4 7h9M17 7h3M4 17h3M11 17h9M15 9.500a2.500 2.500 0 100-5 2.500 2.500 0 000 5zM9 19.500a2.500 2.500 0 100-5 2.500 2.500 0 000 5z"),
  copy: icon("M9 9h11v11H9zM5 15H4V4h11v1"),
  file: icon("M6 3h8l4 4v14H6zM14 3v4h4"),
  reply: icon("M10 6l-6 6 6 6M4 12h9c4 0 7 2 7 6"),
  check: icon("M5 12.500l4.500 4.500L19 7.500"),
  shield: icon("M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6zM12 8v5M12 16v.500"),
};
const LOGO = `<svg class="logo" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="9"/><path d="M8 12h11l-3.500-3.500M24 20H13l3.500 3.500"/></svg>`;

const hue = (name) => [...name].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7) % 6;
const avatar = (name) => `<span class="av h${hue(name)}" aria-hidden="true">${esc(name.slice(0, 1).toUpperCase())}</span>`;
const cap = (name) => esc(name.charAt(0).toUpperCase() + name.slice(1));

function page(title, content, { me, nav = "", flash = "", error = "", hideTitle = false } = {}) {
  const link = (href, id, label) => `<a href="${href}"${nav === id ? ' aria-current="page"' : ""}>${I[id]}<span>${label}</span></a>`;
  const msgs = `${error ? `<p class="msg err" role="alert">${esc(error)}</p>` : ""}${flash ? `<p class="msg ok" role="status">${esc(flash)}</p>` : ""}`;
  return `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#f2f4f8" media="(prefers-color-scheme:light)"><meta name="theme-color" content="#10131c" media="(prefers-color-scheme:dark)">
<title>${esc(title)} · Relay</title><link rel="stylesheet" href="/style.css"><script src="/app.js" defer></script></head><body class="${me ? "in" : "out"}">
<header><a class="brand" href="/">${LOGO}<strong>Relay</strong></a>${
    me ? `<nav aria-label="Utama">${link("/app", "inbox", "Inbox")}${link("/app/send", "send", "Kirim")}${link("/app/people", "people", "Teman")}${link("/app/settings", "settings", "Pengaturan")}</nav><span class="me">${avatar(me)}${esc(me)}</span>` : ""
  }</header><main>${hideTitle ? "" : `<h1>${esc(title)}</h1>`}${msgs}${content}</main></body></html>`;
}

// ---------- keamanan form ----------

// Cookie sudah SameSite=Lax; Origin diperiksa juga supaya form dari situs lain selalu ditolak.
async function form(request, env) {
  const origin = request.headers.get("origin");
  if (origin !== new URL(env.PUBLIC_URL).origin) throw new HttpError(403, "Permintaan ditolak: asal halaman tidak cocok.");
  if (!/^application\/x-www-form-urlencoded\b/i.test(request.headers.get("content-type") || "")) throw new HttpError(415, "Format form tidak didukung.");
  return new URLSearchParams(await readLimited(request, LIMITS.form));
}

const safeNext = (v) => (typeof v === "string" && v.length < 4000 && (v.startsWith("/authorize?") || v === "/app") ? v : "/app");

// ---------- masuk dan daftar ----------

const loginPage = (next, error, status = 200) =>
  html(
    page(
      "Masuk",
      `<form method="post" action="/login" id="login" class="panel"><input type="hidden" name="next" value="${esc(next)}">
<label>Kode masuk atau token<input type="password" name="secret" autocomplete="current-password" required autofocus></label>
<button class="wide">Masuk</button></form>
<details class="help"><summary>Dari mana kodenya?</summary><p>Token muncul saat kamu pertama kali bergabung. Kalau relay sudah terpasang di komputermu, jalankan ini untuk mendapat tautan masuk:</p><pre>${esc(SETUP_CMD)} web</pre></details>
<p class="dim">Belum punya akun? Minta tautan undangan ke teman kantormu.</p>`,
      { error }
    ),
    { status }
  );

const joinPage = (error, name = "", status = 200) =>
  html(
    page(
      "Kirim konteks antar AI, langsung sampai",
      `<p class="lead">Tidak perlu lagi kirim file .md lewat chat. Tulis nama panggilanmu untuk mulai.</p>
<form method="post" action="/join" id="join" class="panel"><label id="code">Kode undangan<input name="invite" autocomplete="off" required></label>
<label>Nama panggilan<input name="name" value="${esc(name)}" placeholder="mis. budi" pattern="[a-z][a-z0-9_\\-]{1,23}" title="Huruf kecil dan angka, minimal 2 karakter" autocapitalize="none" autocomplete="username" required><small>Huruf kecil, tanpa spasi. Teman memakai nama ini untuk mengirim ke kamu.</small></label>
<button class="wide">Gabung</button></form>
<details class="help"><summary>Lebih suka lewat terminal?</summary><pre id="cli">${esc(SETUP_CMD)} setup --invite KODE</pre></details>`,
      { error }
    ),
    { status }
  );

const tokenBox = (token) => `<section class="panel token"><h2>Simpan kunci akunmu</h2><p>Dipakai untuk masuk lagi dari perangkat lain. Hanya muncul sekali ini, dan jangan dibagikan atau ditempel ke chat AI.</p>
<div class="copyrow"><code id="tok">${esc(token)}</code><button type="button" data-copy="tok">${I.copy}Salin</button></div></section>`;

// Langkah menghubungkan tiap AI. Dipakai setelah daftar dan di Pengaturan.
const connectGuide = (env) => {
  const url = `<div class="copyrow"><code id="mcp">${esc(env.PUBLIC_URL)}/mcp</code><button type="button" data-copy="mcp">${I.copy}Salin</button></div>`;
  return `<div class="guide">
<details name="ai"><summary>Claude (web dan aplikasi)</summary><ol><li>Buka Settings, lalu Connectors, lalu Add custom connector.</li><li>Tempel alamat ini, lalu tekan Izinkan saat diminta.${url}</li></ol></details>
<details name="ai"><summary>ChatGPT</summary><ol><li>Nyalakan Developer mode di Settings. Di akun kantor, admin yang mengaktifkannya.</li><li>Tekan tombol tambah, lalu Add custom MCP server.</li><li>Tempel <code>${esc(env.PUBLIC_URL)}/mcp</code>, pilih OAuth, lalu tekan Izinkan.</li></ol></details>
<details name="ai"><summary>Claude Code, OpenCode, Antigravity</summary><p>Jalankan di terminal, lalu tempel kunci akunmu saat diminta:</p><pre>${esc(SETUP_CMD)} login</pre></details>
<details name="ai"><summary>Gemini dan AI lain</summary><p>Tidak perlu dihubungkan. Tempel atau unggah konteks di halaman <a href="/app/send">Kirim</a>, dan pakai tombol Salin untuk AI saat menerima.</p></details></div>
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
  const plain = (l) => oneLine(l.replace(/^[\s#>*_-]+/, "").replace(/[*_`]+/g, ""));
  const lines = body.split("\n").map(plain).filter((l) => /[\p{L}\p{N}]/u.test(l));
  const short = (v, max) => (v.length > max ? v.slice(0, max - 1).trimEnd() + "…" : v);
  const title = short(lines[0] || "Tanpa judul", LIMITS.title);
  return { title, summary: short(lines.slice(1).join(" ") || title, 280), detail: body };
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
  if (!parts.title?.length || !parts.summary?.length) return freeText(text);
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

async function sendPage(env, me, { values = {}, error } = {}) {
  const peers = await acc.peersOf(env, me);
  if (!peers.length) return html(page("Kirim", emptyState("Belum ada teman untuk dikirimi", "Undang satu teman dulu. Cukup kirim tautannya, ia langsung terhubung denganmu.", "/app/people", "Undang teman"), { me, nav: "send" }));
  const to = values.to || (peers.length === 1 ? peers[0] : "");
  const pick = (v, face, label) => `<label class="pick"><input type="radio" name="to" value="${esc(v)}" required${to === v ? " checked" : ""}><span>${face}${label}</span></label>`;
  return html(
    page(
      values.reply ? `Balas #${values.reply}` : "Kirim konteks",
      `<form method="post" action="/app/send" id="send">${values.reply ? `<input type="hidden" name="reply" value="${esc(values.reply)}">` : ""}
<fieldset><legend>Ke siapa?</legend><div class="picks">${peers.map((p) => pick(p, avatar(p), cap(p))).join("")}${peers.length > 1 ? pick("*", `<span class="av all" aria-hidden="true">${I.people}</span>`, "Semua") : ""}</div></fieldset>
<div class="drop" id="drop"><label for="text">Konteksnya</label><textarea id="text" name="text" rows="11" required placeholder="Tempel teks apa saja, atau seret file .md ke sini">${esc(values.text)}</textarea>
<div class="dropbar"><label class="filebtn" hidden>${I.file}Pilih file<input type="file" id="file" accept=".md,.markdown,.txt,text/plain,text/markdown"></label><span id="count" class="dim" aria-live="polite" data-max="${LIMITS.detail}"></span></div></div>
<details class="help"${values.project ? " open" : ""}><summary>Tambah nama project</summary><label>Project<input name="project" value="${esc(values.project)}" placeholder="mis. toko-app" pattern="[a-z0-9][a-z0-9._\\-]*" title="Huruf kecil, angka, titik, - atau _" maxlength="64" autocapitalize="none"></label></details>
<button class="wide">${I.send}Kirim</button></form>
<aside class="tip"><div><strong>Biar AI yang merangkum</strong><p>Salin perintah ini ke Gemini atau AI lain, lalu tempel jawabannya di atas. Fakta dan dugaan otomatis terpisah.</p></div><button type="button" class="quiet" data-copy="tpl">${I.copy}Salin perintah</button><pre id="tpl" hidden>${esc(TEMPLATE)}</pre></aside>`,
      { me, nav: "send", error }
    ),
    { status: error ? 400 : 200 }
  );
}

// ---------- halaman aplikasi ----------

const emptyState = (title, text, href, label) => `<div class="empty">${LOGO}<h2>${title}</h2><p>${text}</p>${href ? `<a class="btn" href="${href}">${label}</a>` : ""}</div>`;
const KIND = { question: "Bertanya", answer: "Menjawab" };
const tag = (t, cls = "") => `<span class="tag ${cls}">${t}</span>`;
const tags = (c) => `${KIND[c.kind] ? tag(KIND[c.kind], c.kind) : ""}${c.project ? tag(esc(c.project)) : ""}`;

async function inboxPage(env, me, view) {
  const tab = (id, label) => `<a href="/app${id ? `?v=${id}` : ""}"${view === id ? ' aria-current="true"' : ""}>${label}</a>`;
  const tabs = `<div class="tabs">${tab("", "Baru")}${tab("semua", "Semua")}${tab("terkirim", "Terkirim")}</div>`;
  let rows;
  if (view === "terkirim") {
    rows = (await listSent(env, me)).map((c) => {
      const who = c.to_owner || "semua";
      const state = c.flags ? tag("Menunggu ditinjau penerima", "held") : c.to_owner ? (c.is_read ? `<span class="seen">${I.check}Dibaca</span>` : `<span class="dim">Terkirim</span>`) : "";
      return `<li><a class="item read" href="/app/card?id=${c.id}">${avatar(who)}<span class="body"><span class="top"><strong>${cap(who)}</strong><time>${ago(c.created_at)}</time></span><span class="ttl">${esc(oneLine(c.title))}</span><span class="tags">${state}${tags(c)}</span></span></a></li>`;
    });
  } else {
    rows = (await listCards(env, me, { includeRead: view === "semua", limit: 50 })).map((c) => {
      const inner = c.quarantined
        ? `<span class="ttl">Ditahan karena mencurigakan</span><span class="snip">Tekan untuk meninjau. AI-mu belum bisa membacanya.</span><span class="tags">${tag("Perlu ditinjau", "held")}</span>`
        : `<span class="ttl">${esc(oneLine(c.title))}</span>${oneLine(c.summary) === oneLine(c.title) ? "" : `<span class="snip">${esc(oneLine(c.summary))}</span>`}<span class="tags">${tags(c)}</span>`;
      return `<li><a class="item${c.is_read ? " read" : ""}" href="/app/card?id=${c.id}">${avatar(c.from_owner)}<span class="body"><span class="top"><strong>${cap(c.from_owner)}</strong><time>${ago(c.created_at)}</time></span>${inner}</span></a></li>`;
    });
  }
  const empty = {
    "": emptyState("Semua sudah dibaca", "Kiriman baru dari teman akan muncul di sini. AI-mu juga bisa mengeceknya langsung.", "/app/send", "Kirim konteks"),
    semua: emptyState("Belum ada kiriman", "Undang teman, lalu minta ia mengirim konteks pertamanya.", "/app/people", "Undang teman"),
    terkirim: emptyState("Belum mengirim apa pun", "Tempel teks atau pilih file .md, pilih teman, selesai.", "/app/send", "Kirim konteks"),
  };
  return html(page("Inbox", `${tabs}${rows.length ? `<ul class="feed">${rows.join("")}</ul>` : empty[view]}`, { me, nav: "inbox" }));
}

// Tampilan kartu untuk manusia. Semua teks di-escape dan markdown tidak dirender.
function cardBody(h) {
  const list = (label, s, cls = "") => {
    const a = parseJson(s, []);
    return a.length ? `<section class="${cls}"><h2>${label}</h2><ul>${a.map((v) => `<li>${esc(oneLine(v))}</li>`).join("")}</ul></section>` : "";
  };
  const facts = parseJson(h.facts, []);
  const files = parseJson(h.files, []);
  const refs = Object.entries(parseJson(h.refs, {}));
  // Untuk teks bebas, ringkasan hanya kutipan dari isi, jadi cukup tampilkan isinya.
  const quoted = h.detail && !h.facts && h.via === "web";
  return `${quoted ? "" : `<p class="sum">${esc(oneLine(h.summary))}</p>`}
${facts.length ? `<section class="facts"><h2>Fakta</h2><ul>${facts.map((f) => `<li>${esc(oneLine(f.claim))}<small>Sumber: ${esc(oneLine(f.source))}</small></li>`).join("")}</ul></section>` : ""}
${list("Dugaan, belum dicek", h.assumptions, "guess")}${list("Keputusan", h.decisions)}${list("Pertanyaan", h.open_questions)}${list("Saran langkah berikut", h.next_steps)}
${files.length ? `<section><h2>File</h2><ul>${files.map((f) => `<li><code>${esc(oneLine(f.path))}</code>${f.note ? ` ${esc(oneLine(f.note))}` : ""}</li>`).join("")}</ul></section>` : ""}
${refs.length ? `<section><h2>Git</h2><ul>${refs.map(([k, v]) => `<li>${esc(k)}: <code>${esc(oneLine(v))}</code></li>`).join("")}</ul></section>` : ""}
${h.detail ? `<section><h2>${quoted ? "Isi" : "Detail"}</h2><div class="detail">${esc(clean(h.detail))}</div></section>` : ""}`;
}

async function cardPage(env, me, id) {
  const h = Number.isSafeInteger(id) && id > 0 ? await loadCard(env, me, id) : null;
  if (!h) return html(page("Kiriman tidak ditemukan", `<p>Mungkin sudah dihapus, atau kamu tidak lagi terhubung dengan pengirimnya.</p><a class="btn" href="/app">Ke inbox</a>`, { me }), { status: 404 });
  const mine = h.from_owner === me;
  const who = mine ? h.to_owner || "semua" : h.from_owner;
  const head = `<a class="back" href="/app${mine ? "?v=terkirim" : ""}">Kembali</a><div class="cardhead">${avatar(who)}<div><strong>${mine ? "Ke " : ""}${cap(who)}</strong><time datetime="${esc(h.created_at)}">${ago(h.created_at)}</time></div><span class="tags">${tags(h)}</span></div>`;
  if (h.quarantined) {
    return html(
      page(
        "Kiriman ditahan",
        `${head}<h1>Kiriman ini ditahan</h1><div class="msg warn">${I.shield}<div><strong>Alasannya: ${esc(h.flags)}.</strong><p>Isi seperti ini bisa dipakai untuk mengelabui AI. AI-mu belum bisa membacanya. Baca dulu, dan kalau ragu tanya ${cap(h.from_owner)} langsung.</p></div></div>
<article class="card">${`<h2 class="t">${esc(oneLine(h.title))}</h2>`}${cardBody(h)}</article>
<form method="post" action="/app/card" class="bar"><input type="hidden" name="id" value="${h.id}"><button name="do" value="read">Tetap tahan</button><button name="do" value="release" class="danger">Aman, izinkan AI membaca</button></form>`,
        { me, nav: "inbox", hideTitle: true }
      )
    );
  }
  if (!mine) await markRead(env, me, h.id);
  const verify = !mine && h.kind !== "question" && !h.facts ? `<p class="dim note">Pengirim tidak mencantumkan sumber. Cek hal penting sebelum dipakai.</p>` : "";
  return html(
    page(
      oneLine(h.title),
      `${head}<h1>${esc(oneLine(h.title))}</h1><article class="card">${cardBody(h)}</article>${verify}
<div class="bar"><button type="button" data-copy="raw">${I.copy}Salin untuk AI</button>${mine ? "" : `<a class="btn quiet" href="/app/send?reply=${h.id}">${I.reply}Balas</a>`}</div><pre id="raw" hidden>${esc(cardForAi(h))}</pre>`,
      { me, nav: "inbox", hideTitle: true }
    )
  );
}

async function peoplePage(env, me, { error, flash, invite } = {}) {
  const links = await acc.describeLinks(env, me);
  const others = (await acc.people(env, me)).filter((p) => p.status === "none");
  const btn = (action, name, label, cls = "quiet") =>
    `<form method="post" action="/app/people"><input type="hidden" name="name" value="${esc(name)}"><button name="do" value="${action}" class="${cls}">${label}</button></form>`;
  const row = (p, sub, buttons) => `<li class="person">${avatar(p.name)}<span class="body"><strong>${cap(p.name)}</strong>${sub ? `<small>${sub}</small>` : ""}</span><span class="acts">${buttons}</span></li>`;
  const section = (title, rows) => (rows.length ? `<h2>${title}</h2><ul class="feed">${rows.join("")}</ul>` : "");
  const share = invite && `Gabung ke Relay biar AI kita bisa saling kirim konteks: ${invite.url}`;
  return html(
    page(
      "Teman",
      `${
        invite
          ? `<section class="panel invite"><h2>Undangan siap</h2><p>Untuk satu orang, berlaku ${LIMITS.inviteDays} hari. Begitu dibuka, kalian langsung terhubung.</p><div class="copyrow"><code id="inv">${esc(invite.url)}</code><button type="button" data-copy="inv">${I.copy}Salin</button></div><a class="btn quiet" href="https://wa.me/?text=${encodeURIComponent(share)}" target="_blank" rel="noopener noreferrer">Kirim lewat WhatsApp</a></section>`
          : `<form method="post" action="/app/people" class="panel invite"><h2>Undang teman</h2><p>Buat tautan, kirim ke orangnya, selesai.</p><button name="do" value="invite">Buat tautan undangan</button></form>`
      }
${section("Ingin terhubung denganmu", links.incoming.map((p) => row(p, `Cocokkan kode ${esc(p.code)} lewat chat`, btn("reject", p.name, "Tolak") + btn("accept", p.name, "Terima", ""))))}
${section("Terhubung", links.connected.map((p) => row(p, "", `<a class="btn quiet" href="/app/send?to=${esc(p.name)}">Kirim</a><details class="more"><summary aria-label="Pilihan untuk ${esc(p.name)}">···</summary>${btn("disconnect", p.name, "Putuskan", "danger")}</details>`)))}
${section("Menunggu jawaban", links.outgoing.map((p) => row(p, `Kode ${esc(p.code)}`, btn("disconnect", p.name, "Batalkan"))))}
${section("Orang lain di kantor", others.map((p) => row(p, "", btn("connect", p.name, "Hubungkan"))))}`,
      { me, nav: "people", error, flash }
    ),
    { status: error ? 400 : 200 }
  );
}

async function settingsPage(env, me, { error, flash } = {}) {
  const u = await env.DB.prepare("SELECT webhook FROM users WHERE name = ?").bind(me).first();
  const { items } = await env.OAUTH_PROVIDER.listUserGrants(me, { limit: 50 });
  const apps = items
    .map(
      (g) => `<li class="person"><span class="body"><strong>${esc(g.metadata?.client || "Aplikasi")}</strong><small>${g.scope.includes("relay:write") ? "Bisa membaca dan mengirim" : "Hanya membaca"}</small></span>
<form method="post" action="/app/settings"><input type="hidden" name="grant" value="${esc(g.id)}"><button name="do" value="revoke" class="quiet">Cabut izin</button></form></li>`
    )
    .join("");
  return html(
    page(
      "Pengaturan",
      `<h2>Hubungkan AI-mu</h2>${connectGuide(env)}
${apps ? `<h2>AI yang terhubung</h2><ul class="feed">${apps}</ul>` : ""}
<h2>Pemberitahuan</h2><form method="post" action="/app/settings" class="panel"><label>Webhook Slack atau Discord<input type="password" name="webhook" autocomplete="off" placeholder="${u.webhook ? "Aktif. Kosongkan lalu simpan untuk mematikan" : "https://hooks.slack.com/services/..."}"><small>Dapat pesan saat ada kiriman baru. Isinya tidak ikut dikirim.</small></label><button name="do" value="webhook" class="quiet">Simpan</button></form>
<h2>Akun</h2><div class="guide"><details><summary>Ganti kunci akun</summary><p>Pakai kalau laptop atau kuncimu hilang. Semua perangkat dan AI yang terhubung langsung keluar.</p><form method="post" action="/app/settings"><button name="do" value="rotate" class="danger">Ganti kunci sekarang</button></form></details>
<details><summary>Hapus akun</summary><p>Semua kiriman dan catatanmu ikut terhapus. Nama ini tidak bisa dipakai lagi.</p><form method="post" action="/app/settings"><label>Ketik <strong>${esc(me)}</strong> untuk melanjutkan<input name="confirm" autocomplete="off" autocapitalize="none"></label><button name="do" value="delete" class="danger">Hapus akun</button></form></details></div>
<form method="post" action="/logout" class="logout"><button class="quiet">Keluar</button></form>`,
      { me, nav: "settings", error, flash }
    ),
    { status: error ? 400 : 200 }
  );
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
<form method="post" action="/authorize" class="panel"><input type="hidden" name="handle" value="${esc(consent.handle)}">${d.scope.includes("offline_access") ? '<input type="hidden" name="offline" value="1">' : ""}
<label class="check"><input type="checkbox" checked disabled> Membaca kiriman untukmu</label>
<label class="check"><input type="checkbox" name="write" value="1"${wantsWrite ? " checked" : ""}> Mengirim ke temanmu atas namamu</label>
<div class="bar"><button name="decision" value="approve">Izinkan</button><button name="decision" value="deny" class="quiet">Tolak</button></div></form><p class="dim">Bukan kamu yang memulai? Tekan Tolak.</p>`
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

async function sentPage(env, me, id) {
  const h = Number.isSafeInteger(id) ? await loadCard(env, me, id) : null;
  if (!h || h.from_owner !== me) return redirect("/app");
  const who = h.to_owner ? cap(h.to_owner) : "semua temanmu";
  const text = h.flags
    ? `Kiriman ini ditandai otomatis (${esc(h.flags)}). ${h.to_owner ? who : "Tiap penerima"} perlu meninjaunya dulu sebelum AI-nya bisa membaca.`
    : `AI ${who} sudah bisa membacanya. Tidak perlu kirim apa-apa lagi lewat chat.`;
  return html(
    page("Terkirim", `<div class="empty done"><span class="tick">${I.check}</span><h1>Terkirim ke ${who}</h1><p>${text}</p><div class="bar"><a class="btn" href="/app/send">Kirim lagi</a><a class="btn quiet" href="/app/card?id=${h.id}">Lihat kiriman</a></div></div>`, { me, nav: "send", hideTitle: true })
  );
}

async function sendFor(env, me, q) {
  const id = Number(q.get("reply"));
  const h = Number.isSafeInteger(id) && id > 0 ? await loadCard(env, me, id) : null;
  const to = q.get("to") || "";
  const values = h && !h.quarantined && h.from_owner !== me ? { reply: h.id, to: h.from_owner, project: h.project || "" } : { to: NAME_RE.test(to) ? to : "" };
  return sendPage(env, me, { values });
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
    if (await loadCard(env, me, id)) await markRead(env, me, id);
    return redirect("/app");
  }

  if (path === "/app/send") {
    const reply = /^[1-9]\d{0,11}$/.test(f.get("reply") || "") ? Number(f.get("reply")) : null;
    const values = { reply, to: f.get("to") || "", project: (f.get("project") || "").trim(), text: f.get("text") || "" };
    try {
      if (values.to !== "*" && !NAME_RE.test(values.to)) throw new ToolError("Pilih dulu mau dikirim ke siapa.");
      if (values.project && !SLUG.test(values.project)) throw new ToolError("Nama project hanya huruf kecil, angka, titik, - atau _.");
      const args = { ...parsePaste(values.text), ...(values.to === "*" ? {} : { to: values.to }), ...(values.project ? { project: values.project } : {}), ...(reply ? { reply_to: reply } : {}) };
      const r = await runTool(env, { ...auth, defer: (p) => ctx.waitUntil(p) }, "handoff_post", args);
      if (r.isError) throw new ToolError(r.text);
      return redirect(`/app/sent?id=${r.text.match(/#(\d+)/)[1]}`);
    } catch (e) {
      if (!(e instanceof ToolError)) throw e;
      return sendPage(env, me, { values, error: e.message });
    }
  }

  if (path === "/app/people") {
    const name = f.get("name");
    try {
      if (action === "invite") return peoplePage(env, me, { invite: await acc.createInvite(env, me) });
      if (action === "connect") {
        const r = await acc.connect(env, me, name);
        return peoplePage(env, me, { flash: r.status === "connected" ? `Terhubung dengan ${name}.` : `Permintaan terkirim ke ${name}. Sebutkan kode ${r.code} supaya ia yakin itu kamu.` });
      }
      if (action === "accept") await acc.accept(env, me, name);
      else if (action === "reject") await acc.unlink(env, me, name, true);
      else if (action === "disconnect") await acc.unlink(env, me, name, false);
      return redirect("/app/people");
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
      if (action === "rotate") {
        const r = await acc.rotateToken(env, me);
        ctx.waitUntil(revokeAllGrants(env, me));
        return html(page("Kunci akun diganti", `<p>Kunci lama sudah mati. Hubungkan ulang AI-mu dengan kunci baru.</p>${tokenBox(r.token)}<h2>Hubungkan lagi</h2>${connectGuide(env)}<a class="btn wide" href="/app">Buka inbox</a>`, { me }), {
          headers: { "set-cookie": await acc.createSession(env, me, r.epoch) },
        });
      }
      if (action === "delete") {
        await acc.deleteAccount(env, me, f.get("confirm"));
        ctx.waitUntil(revokeAllGrants(env, me));
        return html(page("Akun dihapus", "<p>Semua kartu dan context milikmu sudah dihapus.</p>"));
      }
    } catch (e) {
      if (!(e instanceof HttpError)) throw e;
      return settingsPage(env, me, { error: e.message });
    }
  }
  return html(page("Tidak ditemukan", "", { me }), { status: 404 });
}

const asset = (body, type) => new Response(body, { headers: { "content-type": type, "cache-control": "public, max-age=300", "x-content-type-options": "nosniff" } });

export async function handleWeb(request, env, ctx) {
  const url = new URL(request.url);
  const path = url.pathname;
  const isPost = request.method === "POST";
  try {
    if (path === "/style.css") return asset(CSS, "text/css; charset=utf-8");
    if (path === "/app.js") return asset(JS, "text/javascript; charset=utf-8");
    if (path === "/robots.txt") return asset("User-agent: *\nDisallow: /\n", "text/plain");
    if (request.method !== "GET" && !isPost) throw new HttpError(405, "Metode tidak didukung.");
    if (isPost && ["/login", "/join", "/authorize"].includes(path)) await limited(env.RL_AUTH, `web:${clientIp(request)}`);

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
        return html(page(`Halo, ${u.name}`, `${hello}${tokenBox(u.token)}<h2>Pakai AI apa?</h2>${connectGuide(env)}<a class="btn wide" href="/app">Buka inbox</a>`, { me: u.name }), {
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
      await limited(env.RL_USER, `web:${auth.owner}`);
      if (isPost) return await post(request, env, ctx, path, auth);
      if (path === "/app") return await inboxPage(env, auth.owner, ["semua", "terkirim"].includes(url.searchParams.get("v")) ? url.searchParams.get("v") : "");
      if (path === "/app/card") return await cardPage(env, auth.owner, Number(url.searchParams.get("id")));
      if (path === "/app/sent") return await sentPage(env, auth.owner, Number(url.searchParams.get("id")));
      if (path === "/app/send") return await sendFor(env, auth.owner, url.searchParams);
      if (path === "/app/people") return await peoplePage(env, auth.owner);
      if (path === "/app/settings") return await settingsPage(env, auth.owner);
    }
    return html(page("Tidak ditemukan", `<p><a href="/">Ke halaman utama</a></p>`), { status: 404 });
  } catch (e) {
    if (e instanceof HttpError || e instanceof ToolError) return html(page("Tidak bisa diproses", `<p>${esc(e.message)}</p><p><a href="/">Ke halaman utama</a></p>`), { status: e.status || 400 });
    throw e;
  }
}
