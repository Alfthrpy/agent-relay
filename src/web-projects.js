// Halaman project: ringkasan, kiriman, arsip, dan anggota.

import { HttpError, LIMITS, ToolError, parseJson } from "./lib.js";
import * as proj from "./projects.js";
import { clean, oneLine } from "./safety.js";
import { esc } from "./markdown.js";
import { HELD, I, SEC, app, bar, bubble, cap, chats, composer, face, groupUrl, notes, redirect, sendUrl, sentNote, stamp, threadBox } from "./web.js";

export const pid = (v) => (/^[1-9]\d{0,11}$/.test(v || "") ? Number(v) : 0);
const infoUrl = (id) => `/app/project?p=${id}`;
const archiveUrl = (id, o = {}) => `/app/archive?${new URLSearchParams({ p: id, ...Object.fromEntries(Object.entries(o).filter(([, v]) => v)) })}`;
const size = (g) => `${g.members.length} orang`;
const cardLink = (id, title, held) => `<a href="/app/card?id=${Number(id)}">${held ? HELD : esc(oneLine(title))}</a>`;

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

const TABS = { documents: "Dokumen", decisions: "Keputusan", questions: "Pertanyaan", activity: "Riwayat" };

function frame(g, tab, body, acts) {
  const link = (key, href, label) => `<a href="${esc(href)}"${key === tab ? ' aria-current="page"' : ""}>${label}</a>`;
  return `${bar(`<h1>${esc(g.title)}</h1><a href="${infoUrl(g.id)}" aria-label="${size(g)}, lihat anggota">${size(g)}</a>`, acts, "", "proj")}<nav class="tabs" aria-label="Isi project">${link("home", groupUrl(g.id), "Ringkasan")}${link("send", sendUrl(g.id), "Kiriman")}${Object.entries(TABS)
    .map(([k, v]) => link(k, archiveUrl(g.id, { tab: k }), v))
    .join("")}</nav>${g.archived_at ? `<p class="closed">Project ini sudah diarsipkan, jadi hanya bisa dibaca.${g.role === "owner" ? ` <a href="${infoUrl(g.id)}">Buka lagi</a>` : ""}</p>` : ""}${body}`;
}

const act = (id, action, label, { cls = "quiet", ...fields } = {}) =>
  `<form method="post" action="${infoUrl(id)}"><input type="hidden" name="id" value="${id}">${Object.entries(fields).map(([k, v]) => `<input type="hidden" name="${k}" value="${esc(v)}">`).join("")}<button name="do" value="${action}" class="${cls}">${label}</button></form>`;
const by = (n, me) => (n === me ? "Kamu" : cap(n));
const answer = (q) => `<a class="btn quiet" href="/app/send?reply=${Number(q.id)}">Jawab</a>`;

// ---------- ringkasan: apa yang menunggu, apa yang sudah diputuskan ----------

export async function homeProject(env, me, id, { data, focus = "main" } = {}) {
  // data boleh berupa promise: semua diambil sekaligus, keanggotaan diperiksa sebelum apa pun ditampilkan.
  const [loaded, rows] = await Promise.all([data ?? chats(env, me), id ? proj.overviewRows(env, me, id) : null]);
  data = loaded;
  const g = groupOf(data, id);
  if (!g) return missing(me, data);
  const o = { ...rows, question_count: g.question_count };
  const brief = proj.briefText(me, g, rows);
  const open = !g.archived_at;
  const head = (label, n) => `<h2>${label}${n ? `<span>${n}</span>` : ""}</h2>`;
  const all = (n, shown, tab, what) => (n > shown ? `<p class="more-of"><a href="${esc(archiveUrl(id, { tab }))}">Semua ${n} ${what}</a></p>` : "");
  const blank = (text) => `<p class="blank">${text}</p>`;
  // Pertanyaan orang lain dulu, karena itu yang menunggu saya.
  const asked = [...o.questions.filter((q) => q.from_owner !== me), ...o.questions.filter((q) => q.from_owner === me)];
  const question = (q) => {
    const mine = q.from_owner === me;
    const right = !open ? "" : mine ? act(id, "close", "Tandai selesai", { card: q.id, cls: "link" }) : answer(q);
    return `<li><span class="body"><span class="t">${cardLink(q.id, q.title)}</span><small>${by(q.from_owner, me)}, ${stamp(q.created_at)}${mine ? ", menunggu jawaban" : ""}</small></span>${right}</li>`;
  };
  const decision = (d) => `<li><span class="body"><span class="t said">${esc(oneLine(d.text))}</span><small>${source(d, me)}</small></span></li>`;
  const file = (c) => `<li><span class="body"><span class="t">${cardLink(c.id, c.title)}</span><small>${by(c.from_owner, me)}, ${stamp(c.created_at)}</small></span></li>`;
  const copy = `<button type="button" class="quiet" data-copy="brief">${I.copy}Salin ringkasan untuk AI</button>`;
  const body = `<div class="scroll"><div id="live" class="ws" data-url="${groupUrl(id)}"><div class="brief"><div>
<section>${head("Perlu dijawab", o.question_count)}${asked.length ? `<ul class="lines">${asked.map(question).join("")}</ul>${all(o.question_count, asked.length, "questions", "pertanyaan")}` : blank(open ? "Tidak ada pertanyaan yang menunggu. Kirim sebagai Pertanyaan, dan ia tetap di sini sampai dijawab." : "Tidak ada pertanyaan yang tersisa.")}</section>
<section>${head("Keputusan yang berlaku", o.decision_count)}${o.decisions.length ? `<ul class="lines">${o.decisions.map(decision).join("")}</ul>${all(o.decision_count, o.decisions.length, "decisions", "keputusan")}` : blank("Belum ada keputusan. Kirim sebagai Keputusan, satu per baris, supaya semua orang dan AI-nya memakai pegangan yang sama.")}</section></div>
<aside><section>${head("Dokumen terbaru", o.document_count)}${o.documents.length ? `<ul class="lines">${o.documents.map(file).join("")}</ul>${all(o.document_count, o.documents.length, "documents", "dokumen")}` : blank("Belum ada dokumen. File .md yang dikirim ke project ini terkumpul di sini.")}</section></aside></div>
<div class="btns phone">${copy}</div><pre id="brief" hidden>${esc(brief)}</pre></div></div>`;
  return app(me, g.title, { data, current: `p:${id}`, focus, main: frame(g, "home", body, `<span class="desk">${copy}</span>${open ? `<a class="btn" href="${sendUrl(id)}">Kirim</a>` : ""}`) });
}

// Siapa, kapan, dan dari kartu mana sebuah keputusan berasal.
const source = (d, me) => `${by(d.from_owner, me)}, ${stamp(d.created_at)}, ${oneLine(d.text).startsWith(oneLine(d.card_title).replace(/…$/, "")) ? `<a href="/app/card?id=${Number(d.card_id)}">lihat sumber</a>` : `dari ${cardLink(d.card_id, d.card_title)}`}`;

// ---------- kiriman ----------

const KINDS = { note: "Kiriman", question: "Pertanyaan", decision: "Keputusan" };

// Tiap baris satu keputusan. Judulnya baris pertama, supaya terbaca di daftar kiriman.
export function decisionArgs(text) {
  const decisions = clean(text)
    .split("\n")
    .map((s) => oneLine(s.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, "")))
    .filter(Boolean);
  if (!decisions.length) throw new ToolError("Tulis dulu keputusannya, satu per baris.");
  if (decisions.length > LIMITS.items) throw new ToolError(`Maksimal ${LIMITS.items} keputusan sekali kirim.`);
  const long = decisions.find((d) => d.length > LIMITS.item);
  if (long) throw new ToolError(`Satu keputusan maksimal ${LIMITS.item} karakter: "${long.slice(0, 60)}…". Penjelasan panjang bisa dikirim sebagai Kiriman.`);
  const fit = (s, max) => (s.length > max ? `${s.slice(0, max - 1)}…` : s);
  return { title: fit(decisions[0], LIMITS.title), summary: decisions.length > 1 ? fit(decisions.join("; "), LIMITS.summary) : fit(decisions[0], LIMITS.title), decisions };
}

export async function sendPage(env, me, id, { data, sent, values = {}, error } = {}) {
  const [all, rows] = await Promise.all([data ?? chats(env, me), id ? proj.threadRows(env, me, id) : []]);
  data = all;
  const g = groupOf(data, id);
  if (!g) return missing(me, data);
  const cards = rows.reverse();
  // Nama hanya saat pengirimnya berganti. Pertanyaan dan jawaban selalu disebut, karena itu yang menentukan isi Ringkasan.
  const who = (c, i) => {
    const mine = c.from_owner === me;
    const verb = c.quarantined ? "" : c.kind === "question" ? " bertanya" : c.kind === "answer" && !mine ? " menjawab" : "";
    return verb || (!mine && c.from_owner !== cards[i - 1]?.from_owner) ? `${by(c.from_owner, me)}${verb}` : "";
  };
  const list = cards.map((c, i) => bubble(c, me, who(c, i))).join("");
  const empty = g.archived_at
    ? `<li class="hello"><strong>Tidak ada kiriman di project ini.</strong></li>`
    : `<li class="hello"><strong>Belum ada kiriman.</strong>${g.members.length < 2 && g.role === "owner" ? `<a href="${infoUrl(id)}">Tambah anggota</a>, lalu tempel` : "Tempel"} konteks atau file .md di bawah. Kalau AI-mu sudah terhubung, cukup bilang: “kirim konteks ini ke project ${esc(g.slug)}”.</li>`;
  const kind = values.reply && values.kind !== "decision" ? "note" : KINDS[values.kind] ? values.kind : "note";
  const kinds = Object.entries(KINDS)
    .filter(([k]) => !(values.reply && k === "question") && !(values.replace && k !== "decision"))
    .map(([k, v]) => `<label><input type="radio" name="kind" value="${k}"${k === kind ? " checked" : ""}>${k === "note" && values.reply ? "Jawaban" : v}</label>`)
    .join("");
  const replace = values.replace ? `<p class="replying"><input type="hidden" name="replaces" value="${esc(values.replace.ref)}">Menggantikan <strong>${esc(oneLine(values.replace.text))}</strong><a href="${esc(sendUrl(id))}">Batal</a></p>` : "";
  const before = `${replace}<div class="kinds" role="radiogroup" aria-label="Jenis kiriman">${kinds}<span class="hq">Tetap di Ringkasan sampai ada yang menjawab.</span><span class="hd">Satu baris, satu keputusan.</span></div>`;
  const foot = g.archived_at ? "" : composer({ field: "p", value: id, url: sendUrl(id), label: g.title }, { values, error, before, hint: values.replace ? "Tulis keputusan yang baru" : values.reply ? "Tulis jawabannya, atau seret file .md ke sini" : "Tulis, tempel konteks, atau seret file .md ke sini" });
  return app(me, g.title, {
    data,
    current: `p:${id}`,
    status: error ? 400 : 200,
    main: frame(g, "send", `${threadBox(sendUrl(id), list || empty, sentNote(sent, esc(g.title)))}${foot}`, ""),
  });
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

export async function infoPage(env, me, p, { error } = {}) {
  if (p == null) return newPage(env, me);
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
    else if (action === "close") {
      await proj.closeQuestion(env, me, pid(f.get("card")));
      return redirect(f.get("from") === "questions" ? archiveUrl(id, { tab: "questions" }) : groupUrl(id));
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
  documents: "Belum ada dokumen di project ini.",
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
  return {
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
    case "question_closed":
      return `${actor} menandai selesai ${e.card_id ? cardLink(e.card_id, e.card_title || "sebuah pertanyaan") : "sebuah pertanyaan"}`;
    default:
      return `${actor}: ${esc(e.action)}`;
  }
}

function fileNames(c) {
  const names = parseJson(c.files, []).map((x) => oneLine(x.path));
  return names.length > 3 ? `${names.slice(0, 3).join(", ")}, dan ${names.length - 3} file lain` : names.join(", ");
}

export async function archivePage(env, me, q, zone) {
  const id = pid(q.get("p"));
  const tab = Object.hasOwn(TABS, q.get("tab") || "") ? q.get("tab") : "documents";
  const query = oneLine(q.get("q") || "").slice(0, 100);
  const before = /^\d{1,15}$/.test(q.get("before") || "") ? Number(q.get("before")) : null;
  const [data, found] = await Promise.all([chats(env, me), or404(() => proj.projectArchive(env, me, id, { tab, q: query, before }))]);
  const g = found && groupOf(data, id);
  if (!g) return missing(me, data);
  const { items, next } = found;
  const cal = calendar(zone);
  const open = !g.archived_at;
  const item = (main, small, right = "", cls = "") => `<li${cls && ` class="${cls}"`}><span class="body">${main}${small ? `<small>${small}</small>` : ""}</span>${right}</li>`;
  const line = {
    documents: (c) => {
      const held = c.quarantined && c.from_owner !== me;
      return item(`<span class="t">${cardLink(c.id, c.title, held)}</span>`, `${by(c.from_owner, me)}, ${stamp(c.created_at)}${!held && fileNames(c) ? `, ${esc(fileNames(c))}` : ""}`);
    },
    decisions: (d) => {
      const now = d.replaced_by;
      return item(
        `<span class="t said">${esc(oneLine(d.text))}</span>`,
        `${source(d, me)}${now ? `. <a href="/app/card?id=${Number(now.card_id)}">Diganti ${now.from_owner === me ? "olehmu" : `oleh ${cap(now.from_owner)}`}</a> ${stamp(now.created_at)}` : ""}`,
        now || !open ? "" : `<a class="link" href="/app/send?replace=${Number(d.card_id)}.${Number(d.index)}">Ganti</a>`,
        now ? "old" : ""
      );
    },
    questions: (c) => {
      const mine = c.from_owner === me;
      const state = c.status === "answered" ? `<a href="/app/card?id=${Number(c.answer_id)}">Dijawab ${c.answered_by === me ? "olehmu" : `oleh ${cap(c.answered_by || "seseorang")}`}</a>` : c.status === "closed" ? "Ditandai selesai" : "Belum dijawab";
      const right = c.status !== "open" || !open ? "" : `${mine || g.role === "owner" ? act(id, "close", "Tandai selesai", { card: c.id, from: "questions", cls: "link" }) : ""}${mine ? "" : answer(c)}`;
      return item(`<span class="t">${cardLink(c.id, c.title)}</span>`, `${by(c.from_owner, me)}, ${stamp(c.created_at)}. ${state}`, right);
    },
    activity: (e) => item(`<span class="t">${sentence(e, me)}</span>`, "", `<span class="at">${cal.hour(e.at)}</span>`),
  }[tab];
  // Riwayat dibaca per hari. Daftar lain cukup terbaru dulu.
  let list = "";
  if (tab === "activity") {
    let day = "";
    for (const it of items) {
      const d = cal.day(it.at);
      if (d !== day) list += `${day ? "</ul></section>" : ""}<section class="day"><h2>${d}</h2><ul class="lines log">`;
      day = d;
      list += line(it);
    }
    if (day) list += "</ul></section>";
  } else if (items.length) list = `<ul class="lines">${items.map(line).join("")}</ul>`;
  const none = query ? `Tidak ada yang cocok dengan “${esc(query)}”.` : before ? "Tidak ada yang lebih lama." : NONE[tab];
  const pages = [before != null && `<a href="${esc(archiveUrl(id, { tab, q: query }))}">Terbaru</a>`, next != null && `<a href="${esc(archiveUrl(id, { tab, q: query, before: next }))}">Lebih lama</a>`].filter(Boolean);
  const body = `<div class="scroll"><div class="ws"><form action="/app/archive" class="inrow" role="search"><input type="hidden" name="p" value="${id}"><input type="hidden" name="tab" value="${tab}"><input type="search" name="q" value="${esc(query)}" maxlength="100" placeholder="Cari di ${TABS[tab].toLowerCase()}" aria-label="Cari di ${TABS[tab].toLowerCase()}" autocomplete="off"><button class="quiet">Cari</button></form>
<div id="live" data-url="${esc(archiveUrl(id, { tab, q: query, before }))}">${list || `<p class="blank">${none}</p>`}${pages.length ? `<p class="older">${pages.join("")}</p>` : ""}</div></div></div>`;
  return app(me, `${TABS[tab]} ${g.title}`, { data, current: `p:${id}`, main: frame(g, tab, body, `<a class="link" href="/app/export?p=${id}" download>Unduh semua</a>`) });
}

export async function exportPage(env, me, p) {
  const id = pid(p);
  const g = await find(env, me, id);
  if (!g) throw new HttpError(404, "Project tidak ditemukan.");
  return new Response(await proj.exportProject(env, me, id), {
    headers: { ...SEC, "content-type": "text/markdown; charset=utf-8", "content-disposition": `attachment; filename="arsip-${g.slug.replace(/[^a-z0-9._-]/g, "")}.md"`, "cache-control": "no-store" },
  });
}
