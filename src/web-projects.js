// Halaman project: ringkasan, kiriman, arsip, dan anggota.

import { HttpError, LIMITS, NAME_RE, ToolError, parseJson } from "./lib.js";
import * as proj from "./projects.js";
import { clean, oneLine } from "./safety.js";
import { esc } from "./markdown.js";
import { I, SEC, TYPE, app, askItem, markBtn, bar, blank, cap, cardLink, chats, composePage, datalist, dot, face, groupUrl, line, notes, redirect, say, sect, sendUrl, sentNote, sieve, stamp, typeOf } from "./web.js";

export const pid = (v) => (/^[1-9]\d{0,11}$/.test(v || "") ? Number(v) : 0);
const infoUrl = (id) => `/app/project?p=${id}`;
const archiveUrl = (id, o = {}) => `/app/archive?${new URLSearchParams({ p: id, ...Object.fromEntries(Object.entries(o).filter(([, v]) => v)) })}`;
const size = (g) => `${g.members.length} orang`;

// Bukan anggota, sudah dikeluarkan, atau alamatnya salah: semuanya terlihat sama.
async function or404(run) {
  try {
    return await run();
  } catch (e) {
    if (e instanceof HttpError && e.status === 404) return null;
    throw e;
  }
}
const find = (env, me, id) => or404(() => proj.getProject(env, me, id));
// Daftar project di chats() hanya berisi project yang saya ikuti.
const groupOf = (data, id) => data.groups.find((g) => g.id === id);
const missing = (me, data) =>
  app(me, "Project tidak ditemukan", { data, status: 404, main: `${bar("<h1>Project tidak ditemukan</h1>")}<div class="start"><p>Mungkin kamu sudah tidak menjadi anggotanya.</p></div>` });

// ---------- kerangka satu project ----------

const LISTS = { decisions: "Keputusan", questions: "Pertanyaan", documents: "Konteks & dokumen", activity: "Riwayat" };
const esct = (k) => LISTS[k].replace("&", "&amp;");

function frame(g, tab, body, acts) {
  const link = (key, href, label) => `<a href="${esc(href)}"${key === tab ? ' aria-current="page"' : ""}>${label}</a>`;
  const tabs = Object.keys(LISTS).map((k) => link(k, archiveUrl(g.id, { tab: k }), `${esct(k)}${k === "questions" && g.question_count ? `<b aria-label="${g.question_count} belum dijawab">${g.question_count}</b>` : ""}`));
  return `<div id="bar">${bar(`<h1>${esc(g.title)}</h1><a href="${infoUrl(g.id)}" aria-label="${size(g)}, lihat anggota">${size(g)}</a>`, acts, "", "proj")}<nav class="tabs" aria-label="Isi project">${link("home", groupUrl(g.id), "Ringkasan")}${tabs.join("")}</nav>${g.archived_at ? `<p class="closed">Project ini sudah diarsipkan, jadi hanya bisa dibaca.${g.role === "owner" ? ` <a href="${infoUrl(g.id)}">Buka lagi</a>` : ""}</p>` : ""}</div>${body}`;
}

// Keputusan dikumpulkan per kartu, dengan pertanyaan yang dijawab sebagai judulnya.
// max: hanya tampilkan sekian keputusan per kartu. right: tindakan untuk satu keputusan.
function verdicts(items, me, { max = 99, right = () => "" } = {}) {
  const cards = new Map();
  for (const d of items) cards.set(d.card_id, [...(cards.get(d.card_id) || []), d]);
  return [...cards.values()]
    .map((ds) => {
      const d = ds[0];
      const who = (n) => (n === me ? "kamu" : cap(n));
      const question = d.asked_kind === "question";
      // Keputusan yang ditulis langsung sering berjudul sama dengan isinya; cukup tampil sekali.
      const same = !d.asked_id && oneLine(d.text).startsWith(oneLine(d.card_title).replace(/…$/, ""));
      const top = question ? `Menjawab pertanyaan ${who(d.asked_by)}` : d.asked_id ? `Membalas kiriman ${who(d.asked_by)}` : `Keputusan dari ${who(d.from_owner)}`;
      const title = d.asked_id ? cardLink(d.asked_id, d.asked_title) : cardLink(d.card_id, d.card_title);
      const foot = [d.category && esc(d.category), d.asked_id || same ? `<a href="/app/card?id=${Number(d.card_id)}">${same ? "Lihat kiriman" : `${question ? "Dijawab" : "Dibalas"} ${who(d.from_owner)}`}</a>` : "", stamp(d.created_at)].filter(Boolean).join(", ");
      const rows = ds.slice(0, max).map((x) => {
        const now = x.replaced_by;
        return `<li${now ? ' class="old"' : ""}>${I.check}<span class="body"><span class="t">${esc(oneLine(x.text))}</span>${now ? `<small><a href="/app/card?id=${Number(now.card_id)}">Diganti ${who(now.from_owner)}</a>, ${stamp(now.created_at)}</small>` : ""}</span>${right(x)}</li>`;
      });
      const rest = ds.length - rows.length;
      return `<article class="qa"><header><small>${top}${same ? dot(d.fresh) : ""}</small>${same ? "" : `<h3>${title}${dot(d.fresh)}</h3>`}<small>${foot}</small></header><ul>${rows.join("")}</ul>${rest ? `<a class="rest" href="/app/card?id=${Number(d.card_id)}">${rest} keputusan lagi</a>` : ""}</article>`;
    })
    .join("");
}

const act = (id, action, label, { cls = "quiet", ...fields } = {}) =>
  `<form method="post" action="${infoUrl(id)}"><input type="hidden" name="id" value="${id}">${Object.entries(fields).map(([k, v]) => `<input type="hidden" name="${k}" value="${esc(v)}">`).join("")}<button name="do" value="${action}" class="${cls}">${label}</button></form>`;
const by = (n, me) => (n === me ? "Kamu" : cap(n));

// Tombol satu pertanyaan yang masih terbuka: menjawab, dan menandainya terjawab.
const askButtons = (g, c, me, from = "") => {
  if (g.archived_at) return "";
  const mine = c.from_owner === me;
  return `${mine ? "" : `<a class="btn${c.ask_to && c.ask_to !== me ? " quiet" : ""}" href="/app/send?reply=${Number(c.id)}">Jawab</a>`}${mine || g.role === "owner" ? markBtn(g.id, c.id, { from }) : ""}`;
};

// ---------- gambar di ringkasan ----------
// Semuanya SVG dari server: CSP melarang gaya di dalam HTML, dan tetap tampil tanpa skrip.

const PARTS = [
  ["decisions", "kep", "keputusan berlaku", "decided"],
  ["questions", "tan", "menunggu jawaban", "pending"],
  ["documents", "dok", "konteks &amp; dokumen", "filed"],
];
const swatch = (cls) => `<i class="sw ${cls}"></i>`;

const totals = (id, counts) =>
  `<div class="nums">${PARTS.map(([tab, cls, label], i) => `<a href="${esc(archiveUrl(id, { tab, s: tab === "questions" ? "open" : "" }))}"><strong>${counts[i]}</strong><span>${swatch(cls)}${label}</span></a>`).join("")}</div>`;

// Satu batang per topik (kategori). Panjangnya sebanding dengan topik yang paling banyak isinya.
function topics(id, cards) {
  const map = new Map();
  for (const c of cards) {
    const key = (c.category || "").toLowerCase();
    if (!map.has(key)) map.set(key, { name: c.category || "", cards: [], n: [0, 0, 0] });
    const t = map.get(key);
    t.cards.push(c);
    PARTS.forEach(([, , , col], i) => (t.n[i] += Math.max(0, Number(c[col]))));
  }
  const sum = (t) => t.n[0] + t.n[1] + t.n[2];
  const all = [...map.values()].filter(sum).sort((a, b) => !a.name - !b.name || sum(b) - sum(a));
  const max = Math.max(1, ...all.map(sum));
  return all
    .map((t) => {
      let x = 0;
      const bars = PARTS.map(([, cls], i) => {
        const w = (t.n[i] / max) * 100;
        const at = x;
        x += w;
        return w ? `<rect class="${cls}" x="${at.toFixed(2)}%" width="${w.toFixed(2)}%" height="22"/>${w > 5 ? `<text x="${(at + w / 2).toFixed(2)}%" y="15.5">${t.n[i]}</text>` : ""}` : "";
      });
      const c = t.name || "-";
      const links = PARTS.map(([tab, cls, label], i) => (t.n[i] ? `<a href="${esc(archiveUrl(id, { tab, c, s: tab === "questions" ? "open" : "" }))}">${swatch(cls)}${t.n[i]} ${label}</a>` : "")).join("");
      const first = [...t.cards].filter((k) => k.pending || k.decided > 0 || k.filed).sort((a, b) => b.pending - a.pending || b.id - a.id).slice(0, 5);
      const items = first.map((k) => `<li>${cardLink(k.id, k.title)}<small>${k.pending ? "Menunggu jawaban" : k.decided > 0 ? `${k.decided} keputusan` : TYPE[typeOf(k)][0]}</small></li>`).join("");
      return `<details class="topic" data-key="${esc(c)}"><summary><strong>${t.name ? esc(t.name) : "Belum berkategori"}</strong><svg class="stack" height="22" role="img" aria-label="${PARTS.map(([, , label], i) => `${t.n[i]} ${label}`).join(", ")}">${bars.join("")}</svg></summary><p class="parts">${links}</p><ul>${items}</ul></details>`;
    })
    .join("");
}

// Kiriman terakhir, satu baris per orang, dari kiri (lama) ke kanan (baru). Garis menghubungkan kiriman dengan balasannya.
const HUE = { decision: ["kep", "Keputusan"], question: ["tan", "Pertanyaan"], note: ["dok", "Konteks"], doc: ["dok", "Dokumen"], answer: ["jaw", "Jawaban"] };
function flow(cards, me, cal) {
  const last = cards.slice(0, 20).reverse();
  const people = [...new Set(last.map((c) => c.from_owner))];
  if (last.length < 3 || people.length < 2) return "";
  const row = 44;
  const h = people.length * row;
  const x = (i) => `${(((i + 0.5) / last.length) * 100).toFixed(2)}%`;
  const y = (c) => people.indexOf(c.from_owner) * row + row / 2;
  const index = new Map(last.map((c, i) => [c.id, i]));
  let day = "";
  let labeled = -9;
  const days = last.map((c, i) => {
    const d = cal.short(c.created_at);
    if (d === day) return "";
    day = d;
    const text = i - labeled >= 4;
    if (text) labeled = i;
    const at = `${((i / last.length) * 100).toFixed(2)}%`;
    return `${i ? `<line class="grid" x1="${at}" x2="${at}" y1="0" y2="${h}"/>` : ""}${text ? `<text x="${at}" y="${h + 17}">${d}</text>` : ""}`;
  });
  const lanes = people.map((_, i) => `<line class="grid" x1="0" x2="100%" y1="${i * row + row / 2}" y2="${i * row + row / 2}"/>`);
  const links = last.map((c, i) => (index.has(c.reply_to) ? `<line class="tie" x1="${x(index.get(c.reply_to))}" y1="${y(last[index.get(c.reply_to)])}" x2="${x(i)}" y2="${y(c)}"/>` : ""));
  const dots = last.map((c, i) => {
    const type = c.kind !== "question" && c.kind !== "answer" && c.asks && !c.decisions ? "question" : typeOf(c);
    const [cls, label] = HUE[type];
    const text = `${label} dari ${c.from_owner === me ? "kamu" : c.from_owner.charAt(0).toUpperCase() + c.from_owner.slice(1)}, ${cal.short(c.created_at)} ${cal.hour(c.created_at)}: ${oneLine(c.title)}`;
    return `<a href="/app/card?id=${Number(c.id)}" aria-label="${esc(text)}"><title>${esc(text)}</title><circle class="hit" cx="${x(i)}" cy="${y(c)}" r="16"/><circle class="${cls}" cx="${x(i)}" cy="${y(c)}" r="7"/></a>`;
  });
  const key = [["kep", "Keputusan"], ["tan", "Pertanyaan"], ["dok", "Konteks &amp; dokumen"], ["jaw", "Jawaban"]].map(([c, l]) => `<span>${swatch(c)}${l}</span>`).join("");
  return `<p class="legend">${key}</p><div class="flow"><ul>${people.map((n) => `<li>${n === me ? "Kamu" : cap(n)}</li>`).join("")}</ul><svg height="${h + 24}" role="group" aria-label="Urutan ${last.length} kiriman terakhir">${days.join("")}${lanes.join("")}${links.join("")}${dots.join("")}</svg></div>`;
}

// ---------- ringkasan: apa yang menunggu, apa yang sudah diputuskan ----------

export async function homeProject(env, me, id, { data, sent, zone } = {}) {
  // data boleh berupa promise: semua diambil sekaligus, keanggotaan diperiksa sebelum apa pun ditampilkan.
  const [loaded, rows] = await Promise.all([data ?? chats(env, me), id ? proj.overviewRows(env, me, id) : null]);
  data = loaded;
  const g = groupOf(data, id);
  if (!g) return missing(me, data);
  const brief = proj.briefText(me, g, rows);
  const open = !g.archived_at;
  const more = (tab, label) => `<a href="${esc(archiveUrl(id, { tab }))}">${label}</a>`;
  const list = (items) => `<ul class="lines">${items.join("")}</ul>`;
  // Pertanyaan orang lain ditonjolkan, karena itu yang menunggu saya.
  // Yang ditujukan ke saya lebih dulu, yang ditujukan ke orang lain paling akhir.
  const rank = (q) => (q.ask_to === me ? 0 : q.ask_to ? 2 : 1);
  const theirs = rows.questions.filter((q) => q.from_owner !== me).sort((a, b) => rank(a) - rank(b));
  const mine = rows.questions.filter((q) => q.from_owner === me);
  const waiting = theirs.slice(0, 3).map((q) => askItem(q, me, { fresh: q.fresh, buttons: askButtons(g, q, me) }));
  const own = mine.slice(0, 3).map((q) => askItem(q, me, { buttons: askButtons(g, q, me) }));
  // Yang belum dibuka. Pertanyaan yang sudah ada di kotak "menunggu jawaban" tidak diulang; titiknya ada di sana.
  const shown = new Set(theirs.slice(0, 3).map((q) => q.id));
  const unseen = rows.news.filter((c) => !shown.has(c.id));
  const total = rows.news_count - rows.questions.filter((q) => shown.has(q.id) && q.fresh).length;
  const fresh = unseen.slice(0, 5).map((c) => {
    if (c.quarantined) return line("note", cardLink(c.id, "", true), `Dari ${cap(c.from_owner)}, ${stamp(c.created_at)}. AI-mu belum bisa membacanya.`, `<a class="btn quiet" href="/app/card?id=${Number(c.id)}">Tinjau</a>`, { cls: "hold" });
    const n = parseJson(c.decisions, []).length;
    const type = typeOf(c);
    const what = n && type !== "answer" ? `${n} keputusan` : TYPE[type][0];
    const about = c.asked_id ? `. ${c.asked_kind === "question" ? "Menjawab" : "Membalas"} ${cardLink(c.asked_id, c.asked_title)}` : "";
    return line(n && type !== "answer" ? "decision" : type, cardLink(c.id, c.title), `${what} dari ${cap(c.from_owner)}, ${stamp(c.created_at)}${type === "answer" && n ? `, ${n} keputusan` : ""}${about}`, "", { fresh: true });
  });
  // Dua kartu terbaru; sisanya di tab Keputusan.
  const latest = new Set([...new Set(rows.decisions.map((d) => d.card_id))].slice(0, 2));
  const decided = rows.decisions.filter((d) => latest.has(d.card_id));
  const shape = topics(id, rows.cards);
  const sorted = rows.cards.some((c) => c.category);
  const lanes = flow(rows.cards, me, calendar(zone));
  const slug = esc(g.slug);
  const tell = say(
    [
      ...(open ? [["Kirim konteks atau dokumen", `kirim konteks ini ke project ${g.slug} lewat relay`]] : []),
      ["Baca sebelum mulai kerja", `cek project ${g.slug} di relay, lalu lanjutkan kerjaanku`],
      ...(open ? [["Tanya", `tanyakan ke project ${g.slug} lewat relay: `], ["Catat keputusan", `catat keputusan di project ${g.slug} lewat relay: `]] : []),
    ],
    `<div class="gem"><small>Pakai Gemini?</small><button type="button" class="quiet" data-copy="brief">${I.copy}Salin ringkasan project ini</button></div>`
  );
  const body = `<div class="scroll">${sentNote(sent, esc(g.title))}<div id="live" class="ws" data-url="${groupUrl(id)}"><div class="brief"><div>${shape ? totals(id, [rows.decision_count, g.question_count, rows.document_count]) : ""}
${fresh.length ? sect("Baru untukmu", list(fresh), total, total > fresh.length ? `<a href="${esc(archiveUrl(id, { tab: "activity", s: "new" }))}">Lihat semua</a>` : "") : ""}${waiting.length ? sect("Menunggu jawaban", `<ul class="waiting">${waiting.join("")}</ul>`, theirs.length, theirs.length > 3 ? more("questions", "Lihat semua") : "") : ""}${own.length ? sect("Pertanyaanmu, menunggu jawaban", `<ul class="asked">${own.join("")}</ul>`, mine.length) : ""}
${shape ? sect("Isi project per topik", `${sorted ? "" : `<p class="dim">Belum ada kiriman yang diberi kategori, jadi semuanya masih jadi satu.</p>`}<div class="topics">${shape}</div>`, 0, open ? `<a href="${infoUrl(id)}&v=kategori">Atur kategori</a>` : "") : blank(`Belum ada isi. Bilang ke AI-mu: “kirim konteks ini ke project ${slug}”.`)}
${decided.length ? sect("Keputusan terbaru", verdicts(decided, me, { max: 3 }), 0, more("decisions", "Lihat semua")) : ""}
${lanes ? sect("Alur kiriman", lanes, 0, more("activity", "Lihat riwayat")) : ""}</div>
${tell}</div><pre id="brief" hidden>${esc(brief)}</pre><i hidden data-seen="${rows.last_id}"></i></div></div>`;
  return app(me, g.title, { data, current: `p:${id}`, main: frame(g, "home", body, open ? `<a class="btn quiet" href="${sendUrl(id)}">Kirim manual</a>` : "") });
}

// ---------- kirim manual ----------

// Tiap baris satu keputusan. Judulnya baris pertama, supaya terbaca di daftar kiriman.
export function decisionArgs(text) {
  const decisions = clean(text)
    .split("\n")
    .map((s) => oneLine(s.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, "")))
    .filter(Boolean);
  if (!decisions.length) throw new ToolError("Tulis dulu keputusannya, satu per baris.");
  if (decisions.length > LIMITS.items) throw new ToolError(`Maksimal ${LIMITS.items} keputusan sekali kirim.`);
  const long = decisions.find((d) => d.length > LIMITS.item);
  if (long) throw new ToolError(`Satu keputusan maksimal ${LIMITS.item} karakter: "${long.slice(0, 60)}…". Penjelasan panjang bisa dikirim sebagai Konteks atau dokumen.`);
  const fit = (s, max) => (s.length > max ? `${s.slice(0, max - 1)}…` : s);
  return { title: fit(decisions[0], LIMITS.title), summary: decisions.length > 1 ? fit(decisions.join("; "), LIMITS.summary) : fit(decisions[0], LIMITS.title), decisions };
}

export async function sendPage(env, me, id, { data, values, error } = {}) {
  const [loaded, categories] = await Promise.all([data ?? chats(env, me), proj.categoriesOf(env, me, id)]);
  data = loaded;
  const g = groupOf(data, id);
  if (!g) return missing(me, data);
  if (g.archived_at) return homeProject(env, me, id, { data });
  return composePage(me, data, { field: "p", value: id, url: sendUrl(id), back: groupUrl(id), current: `p:${id}`, label: `project ${esc(g.title)}`, kinds: ["note", "question", "decision"], categories, people: g.members.map((m) => m.name ?? m).filter((n) => n !== me) }, { values, error });
}

// ---------- buat dan kelola ----------

export async function newPage(env, me, { title = "", picked = [], error } = {}) {
  const data = await chats(env, me);
  const friends = data.peers.map((n) => `<label><input type="checkbox" name="name" value="${esc(n)}"${picked.includes(n) ? " checked" : ""}>${face(n)}${cap(n)}</label>`).join("");
  return app(me, "Project baru", {
    data,
    current: "/project",
    status: error ? 400 : 200,
    main: `${bar("<h1>Project baru</h1>")}<div class="scroll"><div class="col">${notes(error)}<form method="post" action="/app/project"><label>Nama project<input name="title" value="${esc(title)}" placeholder="mis. Toko Online" maxlength="${LIMITS.groupTitle}" autocomplete="off" required${title ? "" : " autofocus"}></label>
${friends ? `<fieldset><legend>Siapa saja yang ikut</legend><div class="picks">${friends}</div></fieldset>` : `<p class="dim">Belum ada teman yang bisa diajak. Kamu bisa menambahkannya nanti.</p>`}
<button name="do" value="create">Buat project</button></form></div></div>`,
  });
}

// Semua kartu dalam satu formulir, yang belum berkategori dulu.
async function categoryPage(env, me, id, { error, typed } = {}) {
  const [data, cards, cats] = await Promise.all([chats(env, me), or404(() => proj.categoryCards(env, me, id)), proj.categoriesOf(env, me, id)]);
  const g = cards && groupOf(data, id);
  if (!g) return missing(me, data);
  if (g.archived_at) return homeProject(env, me, id, { data });
  const row = (c) => {
    const n = parseJson(c.decisions, []).length;
    const type = n ? "decision" : typeOf(c);
    const was = typed?.get(`w${c.id}`) ?? c.category ?? "";
    return line(type, cardLink(c.id, c.title), `${n ? `${n} keputusan` : TYPE[type][0]} dari ${c.from_owner === me ? "kamu" : cap(c.from_owner)}`, `<input type="hidden" name="w${c.id}" value="${esc(was)}"><input name="c${c.id}" list="cats" value="${esc(typed?.get(`c${c.id}`) ?? c.category ?? "")}" maxlength="${LIMITS.category}" placeholder="Kategori" aria-label="Kategori untuk ${esc(oneLine(c.title))}" autocomplete="off">`);
  };
  return app(me, `Kategori ${g.title}`, {
    data,
    current: `p:${id}`,
    status: error ? 400 : 200,
    main: `${bar("<h1>Atur kategori</h1>", "", archiveUrl(id, { tab: "decisions" }))}<div class="scroll"><div class="col">${notes(error)}
<p class="dim">Satu kiriman satu kategori, maksimal ${LIMITS.categories} per project. Berlaku untuk semua anggota.</p><div class="hand"><small>Lebih cepat, bilang ke AI-mu:</small><div><span id="say0">rapikan kategori semua kiriman di project ${esc(g.slug)} di relay</span><button type="button" class="link" data-copy="say0" aria-label="Salin kalimat ini">${I.copy}</button></div></div>
${cards.length ? `<form method="post" action="/app/project" data-done class="catform"><input type="hidden" name="id" value="${id}">${datalist(cats)}<ul class="lines">${cards.map(row).join("")}</ul><p class="save"><button name="do" value="categorize">Simpan</button></p></form>` : blank("Belum ada kiriman di project ini.")}</div></div>`,
  });
}

export async function infoPage(env, me, p, { error, view } = {}) {
  if (p == null) return newPage(env, me);
  if (view === "kategori") return categoryPage(env, me, pid(p));
  const id = pid(p);
  const data = await chats(env, me);
  const g = groupOf(data, id);
  if (!g) return missing(me, data);
  const owner = g.role === "owner";
  const open = !g.archived_at;
  const inside = new Set(g.members.map((m) => m.name));
  const members = g.members.map((m) => {
    const out = owner && open && m.name !== me ? `<details class="more"><summary aria-label="Keluarkan ${cap(m.name)}">Keluarkan</summary>${act(id, "remove", `Ya, keluarkan ${cap(m.name)}`, { name: m.name, cls: "danger" })}</details>` : "";
    return `<li>${face(m.name)}<span class="body"><strong>${cap(m.name)}</strong>${m.name === me ? " (kamu)" : ""}${m.role === "owner" ? "<small>Pemilik</small>" : ""}</span>${out}</li>`;
  });
  const others = owner && open ? data.peers.filter((n) => !inside.has(n)) : [];
  const add = others.map((n) => `<li>${face(n)}<span class="body"><strong>${cap(n)}</strong></span>${act(id, "add", "Tambah", { name: n })}</li>`);
  const more = (label, text, button) => `<details><summary>${label}</summary><p>${text}</p>${button}</details>`;
  const leaveText = owner && g.members.length > 1 ? "Kepemilikan pindah ke anggota terlama." : owner ? "Kamu anggota terakhir, jadi project ini sekaligus diarsipkan." : "";
  const manage = [
    owner && open && more("Arsipkan project ini", "Semua anggota tetap bisa membaca dan mencari isinya, tapi tidak ada yang bisa mengirim lagi. Kamu bisa membukanya lagi kapan saja.", act(id, "archive", "Ya, arsipkan")),
    owner && !open && more("Buka lagi project ini", "Project kembali ke daftar dan semua anggota bisa mengirim lagi.", act(id, "reopen", "Ya, buka lagi")),
    more("Keluar dari project ini", `Kamu tidak bisa lagi membaca kiriman orang lain di sini. Kirimanmu tetap ada di sini. ${leaveText}`, act(id, "leave", "Ya, keluar", { cls: "danger" })),
  ];
  return app(me, g.title, {
    data,
    current: `p:${id}`,
    status: error ? 400 : 200,
    main: `${bar(`<h1>${esc(g.title)}</h1>`, "", groupUrl(id))}<div class="scroll"><div class="col">${notes(error)}<h2>${size(g)}</h2><ul class="rows">${members.join("")}</ul>
${add.length ? `<h2 class="sep">Tambah dari temanmu</h2><ul class="rows">${add.join("")}</ul>` : ""}
<div class="guide sep">${manage.filter(Boolean).join("")}</div></div></div>`,
  });
}

export async function postProject(env, me, f) {
  const action = f.get("do");
  const id = pid(f.get("id"));
  const name = f.get("name") || "";
  try {
    if (action === "create") return redirect(groupUrl((await proj.createProject(env, me, { title: f.get("title") || "", members: [...new Set(f.getAll("name"))] })).id));
    if (!id) throw new HttpError(404, "Project tidak ditemukan.");
    if (action === "add") await proj.addMember(env, me, id, name);
    else if (action === "remove") await proj.removeMember(env, me, id, name);
    else if (action === "archive") await proj.archiveProject(env, me, id);
    else if (action === "reopen") await proj.reopenProject(env, me, id);
    else if (action === "close" || action === "ask-open") {
      const card = pid(f.get("card"));
      await proj.closeQuestion(env, me, card, action === "close");
      return redirect(f.get("from") === "questions" ? archiveUrl(id, { tab: "questions" }) : f.get("from") === "card" ? `/app/card?id=${card}` : groupUrl(id));
    } else if (action === "categorize") {
      // Hanya yang diubah di layar pengirim. was = nilai yang ia lihat, supaya perubahan orang lain tidak tertimpa.
      const items = [...f].flatMap(([k, v]) => {
        const card = /^c\d+$/.test(k) ? pid(k.slice(1)) : 0;
        const was = f.get(`w${card}`) ?? "";
        return card && oneLine(v).trim() !== was ? [{ card, category: v, was }] : [];
      });
      if (items.length > 100) throw new HttpError(400, "Terlalu banyak sekaligus.");
      try {
        await proj.categorize(env, me, id, items);
      } catch (e) {
        if (e instanceof ToolError) return categoryPage(env, me, id, { error: e.message, typed: f });
        throw e;
      }
      return redirect(archiveUrl(id, { tab: "decisions" }));
    } else if (action === "leave") {
      await proj.leaveProject(env, me, id);
      return redirect("/app");
    } else throw new HttpError(400, "Perintah tidak dikenal.");
    return redirect(action === "add" || action === "remove" ? infoUrl(id) : groupUrl(id));
  } catch (e) {
    if (!(e instanceof HttpError)) throw e;
    if (action === "create") return newPage(env, me, { title: f.get("title") || "", picked: f.getAll("name"), error: e.message });
    return infoPage(env, me, String(id), { error: e.message });
  }
}

export function archivedPage(me, data, focus = "main") {
  const rows = data.groups.filter((g) => g.archived_at).map((g) => `<li><span class="body"><span class="t"><a href="${groupUrl(g.id)}">${esc(g.title)}</a></span><small>${size(g)}, diarsipkan ${stamp(g.archived_at)}</small></span></li>`);
  return app(me, "Arsip project", {
    data,
    current: "/archived",
    focus,
    main: `${bar("<h1>Arsip project</h1>")}<div class="scroll"><div class="ws">${rows.length ? `<ul class="lines">${rows.join("")}</ul>` : `<p class="dim">Belum ada project yang diarsipkan.</p>`}</div></div>`,
  });
}

// ---------- arsip ----------

const NONE = {
  documents: "Belum ada konteks atau dokumen di project ini.",
  decisions: "Belum ada keputusan yang dicatat.",
  questions: "Belum ada pertanyaan.",
  activity: "Belum ada riwayat.",
};

// Tanggal dikelompokkan di server, jadi perlu zona waktu pembaca. Cloudflare memberikannya di request.cf.
function calendar(zone) {
  let timeZone = "Asia/Jakarta";
  try {
    if (zone) timeZone = new Intl.DateTimeFormat("id-ID", { timeZone: zone }).resolvedOptions().timeZone;
  } catch {}
  const long = new Intl.DateTimeFormat("id-ID", { timeZone, day: "numeric", month: "long", year: "numeric" });
  const hour = new Intl.DateTimeFormat("id-ID", { timeZone, hour: "2-digit", minute: "2-digit" });
  const today = long.format(new Date());
  const yesterday = long.format(new Date(Date.now() - 864e5));
  const brief = new Intl.DateTimeFormat("id-ID", { timeZone, day: "numeric", month: "short" });
  return {
    short: (at) => brief.format(new Date(at)),
    day: (at) => {
      const d = long.format(new Date(at));
      return d === today ? "Hari ini" : d === yesterday ? "Kemarin" : d;
    },
    hour: (at) => hour.format(new Date(at)),
  };
}

// Aktivitas dibaca sebagai kalimat biasa.
function sentence(e, me) {
  const who = (n, start) => (!n ? (start ? "Seseorang" : "seseorang") : n === me ? (start ? "Kamu" : "kamu") : cap(n));
  const actor = who(e.actor, true);
  const target = who(e.target);
  switch (e.action) {
    case "sent":
      return `${actor} mengirim <a href="/app/card?id=${Number(e.card_id)}">${e.card_title === "Kiriman ditahan" ? "sesuatu yang ditahan" : esc(oneLine(e.card_title))}</a>`;
    case "created":
      return `${actor} membuat project ini`;
    case "member_added":
      return `${actor} menambahkan ${target}`;
    case "member_removed":
      return `${actor} mengeluarkan ${target}`;
    case "member_left":
      return `${who(e.target || e.actor, true)} keluar dari project`;
    case "owner_changed":
      return `${who(e.target || e.actor, true)} menjadi pemilik`;
    case "archived":
      return `${actor} mengarsipkan project`;
    case "reopened":
      return `${actor} membuka lagi project`;
    case "categorized":
      return `${actor} mengatur kategori ${Number(e.target) || "beberapa"} kiriman`;
    case "question_closed":
      return `${actor} menandai terjawab ${e.card_id ? cardLink(e.card_id, e.card_title || "sebuah pertanyaan") : "sebuah pertanyaan"}`;
    case "question_reopened":
      return `${actor} membuka lagi ${e.card_id ? cardLink(e.card_id, e.card_title || "sebuah pertanyaan") : "sebuah pertanyaan"}`;
    default:
      return `${actor}: ${esc(e.action)}`;
  }
}

function fileNames(c) {
  const names = parseJson(c.files, []).map((x) => oneLine(x.path));
  return names.length > 3 ? `${names.slice(0, 3).join(", ")}, dan ${names.length - 3} file lain` : names.join(", ");
}

const NEW = ["new", "Belum dibuka"];
// Pilihan status tiap daftar. Keputusan yang sudah diganti disembunyikan kecuali diminta.
const STATES = {
  decisions: ["Masih berlaku", [NEW, ["replaced", "Sudah diganti"], ["all", "Berlaku dan diganti"]]],
  questions: ["Semua status", [NEW, ["open", "Belum dijawab"], ["answered", "Sudah dijawab"], ["closed", "Ditandai terjawab"]]],
  documents: ["Semua jenis", [NEW, ["doc", "Dokumen"], ["note", "Konteks"]]],
  activity: ["Semua kejadian", [NEW, ["sent", "Kiriman"], ["event", "Anggota dan project"]]],
};

export async function archivePage(env, me, q, zone) {
  const id = pid(q.get("p"));
  const tab = Object.hasOwn(LISTS, q.get("tab") || "") ? q.get("tab") : "documents";
  const query = oneLine(q.get("q") || "").slice(0, 100);
  const s = STATES[tab][1].some(([v]) => v === q.get("s")) ? q.get("s") : "";
  const who = NAME_RE.test(q.get("w") || "") ? q.get("w") : "";
  const category = oneLine(q.get("c") || "").slice(0, LIMITS.category);
  const before = /^\d{1,15}$/.test(q.get("before") || "") ? Number(q.get("before")) : null;
  const status = s === "all" ? "" : s || (tab === "decisions" ? "active" : "");
  const here = { tab, q: query, c: category, s, w: who };
  const [data, found, cats] = await Promise.all([chats(env, me), or404(() => proj.projectArchive(env, me, id, { tab, q: query, who, status, category, before })), tab === "activity" ? [] : proj.categoriesOf(env, me, id)]);
  const g = found && groupOf(data, id);
  if (!g) return missing(me, data);
  const { items, next } = found;
  const cal = calendar(zone);
  const open = !g.archived_at;
  const row = {
    documents: (c) => {
      const held = c.quarantined && c.from_owner !== me;
      return line(typeOf(c), cardLink(c.id, c.title, held), `${by(c.from_owner, me)}, ${stamp(c.created_at)}${c.category ? `, ${esc(c.category)}` : ""}${!held && fileNames(c) ? `, ${esc(fileNames(c))}` : ""}`, "", { fresh: !held && c.fresh });
    },
    questions: (c) => {
      const mine = c.from_owner === me;
      const small = `${mine ? "dari kamu" : `dari ${cap(c.from_owner)}`}, ${stamp(c.created_at)}${c.category ? `, ${esc(c.category)}` : ""}`;
      if (c.status === "open") return askItem(c, me, { small: c.category ? `, ${esc(c.category)}` : "", max: 9, fresh: c.self_fresh, buttons: askButtons(g, c, me, "questions") });
      const n = c.answer_decisions;
      const reply = c.status === "answered" ? `<small class="reply">${I.reply}<span>${c.answered_by === me ? "Jawabanmu" : `Jawaban ${cap(c.answered_by || "seseorang")}`}${n ? `, ${n} keputusan` : ""}<strong>${cardLink(c.answer_id, c.answer_title)}${dot(c.answer_fresh)}</strong></span></small>` : "";
      const right = c.status === "closed" && open && (mine || g.role === "owner") ? markBtn(id, c.id, { undo: true, from: "questions" }) : "";
      return line("question", cardLink(c.id, c.title), `Pertanyaan ${small}${c.status === "closed" ? ". Ditandai terjawab" : ""}`, right, { after: reply, fresh: c.self_fresh });
    },
    activity: (e) => `<li><span class="body"><span class="t">${sentence(e, me)}${dot(e.fresh)}</span></span><time class="at" data-hour datetime="${esc(e.at)}">${cal.hour(e.at)}</time></li>`,
  }[tab];
  // Riwayat dibaca per hari. Daftar lain cukup terbaru dulu.
  let list = "";
  if (tab === "activity") {
    let day = "";
    for (const it of items) {
      const d = cal.day(it.at);
      if (d !== day) list += `${day ? "</ul></section>" : ""}<section class="day"><h2>${d}</h2><ul class="lines log">`;
      day = d;
      list += row(it);
    }
    if (day) list += "</ul></section>";
  } else if (tab === "questions") {
    // Dua kelompok: yang masih menunggu, lalu yang sudah selesai.
    const wait = items.filter((c) => c.status === "open");
    const done = items.filter((c) => c.status !== "open");
    list = `${wait.length ? sect("Menunggu jawaban", `<ul class="asked">${wait.map(row).join("")}</ul>`, query || who || category || s === "new" || before ? 0 : g.question_count) : ""}${done.length ? sect("Sudah terjawab", `<ul class="lines">${done.map(row).join("")}</ul>`) : ""}`;
  } else if (tab === "decisions") list = verdicts(items, me, { right: (d) => (d.replaced_by || !open ? "" : `<a class="link" href="/app/send?replace=${Number(d.card_id)}.${Number(d.index)}">Ganti</a>`) });
  else if (items.length) list = `<ul class="lines">${items.map(row).join("")}</ul>`;
  const sifted = query || who || category || s;
  const none = before ? "Tidak ada yang lebih lama." : sifted ? `Tidak ada yang cocok. <a href="${esc(archiveUrl(id, { tab }))}" data-swap>Hapus penyaring</a>` : NONE[tab];
  const pages = [before != null && `<a href="${esc(archiveUrl(id, here))}">Terbaru</a>`, next != null && `<a href="${esc(archiveUrl(id, { ...here, before: next }))}">Lebih lama</a>`].filter(Boolean);
  const names = found.people.map((n) => [n, n === me ? "Kamu" : n.charAt(0).toUpperCase() + n.slice(1)]);
  const selects = [
    ...(tab === "activity" ? [] : [["c", "Semua kategori", category, cats.length ? [...cats.map((c) => [c.name, c.name]), ["-", "Tanpa kategori"]] : []]]),
    ["s", STATES[tab][0], s, STATES[tab][1]],
    ["w", "Semua orang", who, names.length > 1 ? names : []],
  ];
  const what = { documents: "Cari isi atau nama file", decisions: "Cari keputusan atau pertanyaannya", questions: "Cari pertanyaan atau jawabannya", activity: "Cari di riwayat" }[tab];
  const sort = open && tab !== "activity" ? `<a class="link" href="${infoUrl(id)}&v=kategori">Atur kategori</a>` : "";
  const body = `<div class="scroll"><div class="ws">${sieve("/app/archive", { p: id, tab }, { q: query, what, selects }, sort)}
<div id="live" data-url="${esc(archiveUrl(id, { ...here, before }))}">${list || blank(none)}${pages.length ? `<p class="older">${pages.join("")}</p>` : ""}</div></div></div>`;
  return app(me, `${LISTS[tab]} ${g.title}`, { data, current: `p:${id}`, main: frame(g, tab, body, `<a class="link" href="/app/export?p=${id}" download>Unduh semua</a>`) });
}

export async function exportPage(env, me, p) {
  const id = pid(p);
  const g = await find(env, me, id);
  if (!g) throw new HttpError(404, "Project tidak ditemukan.");
  return new Response(await proj.exportProject(env, me, id), {
    headers: { ...SEC, "content-type": "text/markdown; charset=utf-8", "content-disposition": `attachment; filename="arsip-${g.slug.replace(/[^a-z0-9._-]/g, "")}.md"`, "cache-control": "no-store" },
  });
}
