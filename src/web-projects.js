// Halaman grup project: percakapan, anggota, dan arsip.

import { HttpError, LIMITS, parseJson } from "./lib.js";
import * as proj from "./projects.js";
import { oneLine } from "./safety.js";
import { esc } from "./markdown.js";
import { HELD, SEC, app, bar, bubble, cap, chats, composer, face, groupFace, groupUrl, notes, redirect, sentNote, threadBox } from "./web.js";

export const pid = (v) => (/^[1-9]\d{0,11}$/.test(v || "") ? Number(v) : 0);
const infoUrl = (id) => `/app/project?p=${id}`;
const archiveUrl = (id, o = {}) => `/app/archive?${new URLSearchParams({ p: id, ...Object.fromEntries(Object.entries(o).filter(([, v]) => v)) })}`;
const size = (g) => `${g.members.length} orang`;

// Bukan anggota, sudah dikeluarkan, atau alamatnya salah: semuanya terlihat sama.
async function find(env, me, id) {
  try {
    return id ? await proj.getProject(env, me, id) : null;
  } catch (e) {
    if (e instanceof HttpError && e.status === 404) return null;
    throw e;
  }
}
const missing = (me, data) =>
  app(me, "Grup tidak ditemukan", { data, status: 404, main: `${bar("<h1>Grup tidak ditemukan</h1>")}<div class="start"><p>Mungkin kamu sudah tidak menjadi anggotanya.</p></div>` });

// ---------- percakapan ----------

export async function groupPage(env, me, id, { data, focus = "main", sent, values, error } = {}) {
  data ??= await chats(env, me);
  const g = await find(env, me, id);
  if (!g) return missing(me, data);
  const cards = (await proj.listProjectThread(env, me, id)).reverse();
  const title = esc(g.title);
  const list = cards.map((c, i) => bubble(c, me, c.from_owner !== me && c.from_owner !== cards[i - 1]?.from_owner ? c.from_owner : "")).join("");
  const alone = g.members.length < 2;
  const empty = g.archived_at
    ? `<li class="hello"><strong>Tidak ada kiriman di grup ini.</strong></li>`
    : `<li class="hello"><strong>${alone ? "Belum ada anggota lain." : `Kirim konteks pertama ke ${title}.`}</strong>${
        alone
          ? `${g.role === "owner" ? `<a href="${infoUrl(id)}">Tambah anggota</a>, lalu kirim` : "Kirim"} teks atau file .md di bawah.`
          : `Tempel teks atau file .md di bawah. Kalau AI-mu sudah terhubung, cukup bilang: “kirim konteks ini ke project ${esc(g.slug)}”.`
      }</li>`;
  const foot = g.archived_at
    ? `<p class="closed">Grup ini sudah diarsipkan, jadi hanya bisa dibaca.${g.role === "owner" ? ` <a href="${infoUrl(id)}">Buka lagi</a>` : ""}</p>`
    : composer({ field: "p", value: id, url: groupUrl(id), label: g.title }, { values, error });
  return app(me, g.title, {
    data,
    current: `p:${id}`,
    focus,
    status: error ? 400 : 200,
    main: `${bar(`${groupFace(g.title)}<h1>${title}</h1><a href="${infoUrl(id)}" id="size" aria-label="${size(g)}, lihat anggota">${size(g)}</a>`, `<a class="link" href="${archiveUrl(id)}">Arsip</a>`)}${threadBox(groupUrl(id), list || empty, sentNote(sent, title))}${foot}`,
  });
}

// ---------- buat dan kelola ----------

export async function newPage(env, me, { title = "", picked = [], error } = {}) {
  const data = await chats(env, me);
  const friends = data.peers.map((n) => `<label><input type="checkbox" name="name" value="${esc(n)}"${picked.includes(n) ? " checked" : ""}>${face(n)}${cap(n)}</label>`).join("");
  return app(me, "Grup project baru", {
    data,
    current: "/project",
    status: error ? 400 : 200,
    main: `${bar("<h1>Grup project baru</h1>")}<div class="scroll"><div class="col">${notes(error)}<form method="post" action="/app/project"><label>Nama project<input name="title" value="${esc(title)}" placeholder="mis. Toko Online" maxlength="${LIMITS.groupTitle}" autocomplete="off" required${title ? "" : " autofocus"}></label>
${friends ? `<fieldset><legend>Siapa saja yang ikut</legend><div class="picks">${friends}</div></fieldset>` : `<p class="dim">Belum ada teman yang bisa diajak. Kamu bisa menambahkannya nanti.</p>`}
<button name="do" value="create">Buat grup</button></form></div></div>`,
  });
}

const act = (id, action, label, { name, cls = "quiet" } = {}) =>
  `<form method="post" action="${infoUrl(id)}"><input type="hidden" name="id" value="${id}">${name ? `<input type="hidden" name="name" value="${esc(name)}">` : ""}<button name="do" value="${action}" class="${cls}">${label}</button></form>`;

export async function infoPage(env, me, p, { error } = {}) {
  if (p == null) return newPage(env, me);
  const id = pid(p);
  const [data, g] = await Promise.all([chats(env, me), find(env, me, id)]);
  if (!g) return missing(me, data);
  const owner = g.role === "owner";
  const open = !g.archived_at;
  const inside = new Set(g.members.map((m) => m.name));
  const members = g.members.map((m) => {
    const out = owner && open && m.name !== me ? `<details class="more"><summary aria-label="Keluarkan ${cap(m.name)}">Keluarkan</summary>${act(id, "remove", `Ya, keluarkan ${cap(m.name)}`, { name: m.name, cls: "danger" })}</details>` : "";
    return `<li>${face(m.name)}<span class="body"><strong>${cap(m.name)}</strong>${m.name === me ? " (kamu)" : ""}${m.role === "owner" ? "<small>Pemilik grup</small>" : ""}</span>${out}</li>`;
  });
  const others = owner && open ? data.peers.filter((n) => !inside.has(n)) : [];
  const add = others.map((n) => `<li>${face(n)}<span class="body"><strong>${cap(n)}</strong></span>${act(id, "add", "Tambah", { name: n })}</li>`);
  const more = (label, text, button) => `<details><summary>${label}</summary><p>${text}</p>${button}</details>`;
  const leaveText = owner && g.members.length > 1 ? "Kepemilikan pindah ke anggota terlama." : owner ? "Kamu anggota terakhir, jadi grup ini sekaligus diarsipkan." : "";
  const manage = [
    owner && open && more("Arsipkan project", "Semua anggota tetap bisa membaca dan mencari isinya, tapi tidak ada yang bisa mengirim lagi. Kamu bisa membukanya lagi kapan saja.", act(id, "archive", "Ya, arsipkan")),
    owner && !open && more("Buka lagi project ini", "Grup kembali ke daftar dan semua anggota bisa mengirim lagi.", act(id, "reopen", "Ya, buka lagi")),
    more("Keluar dari grup", `Kamu tidak bisa lagi membaca kiriman orang lain di sini. Kirimanmu tetap ada di arsip grup. ${leaveText}`, act(id, "leave", "Ya, keluar", { cls: "danger" })),
  ];
  return app(me, g.title, {
    data,
    current: `p:${id}`,
    status: error ? 400 : 200,
    main: `${bar(`<h1>${esc(g.title)}</h1>`, `<a class="link" href="${archiveUrl(id)}">Arsip</a>`, groupUrl(id))}<div class="scroll"><div class="col">${notes(error)}<h2>${size(g)}</h2><ul class="rows">${members.join("")}</ul>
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
    if (!id) throw new HttpError(404, "Grup tidak ditemukan.");
    if (action === "add") await proj.addMember(env, me, id, name);
    else if (action === "remove") await proj.removeMember(env, me, id, name);
    else if (action === "archive") await proj.archiveProject(env, me, id);
    else if (action === "reopen") await proj.reopenProject(env, me, id);
    else if (action === "leave") {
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
  const rows = data.groups.filter((g) => g.archived_at).map((g) => `<li>${groupFace(g.title)}<span class="body"><a href="${groupUrl(g.id)}">${esc(g.title)}</a><small>${size(g)}</small></span></li>`);
  return app(me, "Arsip project", {
    data,
    current: "/archived",
    focus,
    main: `${bar("<h1>Arsip project</h1>")}<div class="scroll"><div class="col">${rows.length ? `<ul class="rows log">${rows.join("")}</ul>` : `<p class="dim">Belum ada project yang diarsipkan.</p>`}</div></div>`,
  });
}

// ---------- arsip ----------

const TABS = { documents: "Dokumen", decisions: "Keputusan", activity: "Aktivitas" };
const NONE = { documents: "Belum ada dokumen di grup ini.", decisions: "Belum ada keputusan yang dicatat.", activity: "Belum ada aktivitas." };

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
      return `${actor} membuat grup ini`;
    case "member_added":
      return `${actor} menambahkan ${target}`;
    case "member_removed":
      return `${actor} mengeluarkan ${target}`;
    case "member_left":
      return `${who(e.target || e.actor, true)} keluar dari grup`;
    case "owner_changed":
      return `${who(e.target || e.actor, true)} menjadi pemilik grup`;
    case "archived":
      return `${actor} mengarsipkan grup`;
    case "reopened":
      return `${actor} membuka lagi grup`;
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
  const [data, g] = await Promise.all([chats(env, me), find(env, me, id)]);
  if (!g) return missing(me, data);
  const tab = Object.hasOwn(TABS, q.get("tab") || "") ? q.get("tab") : "documents";
  const query = oneLine(q.get("q") || "").slice(0, 100);
  const before = /^\d{1,15}$/.test(q.get("before") || "") ? Number(q.get("before")) : null;
  const { items, next } = await proj.projectArchive(env, me, id, { tab, q: query, before });
  const cal = calendar(zone);
  const by = (n) => (n === me ? "Kamu" : cap(n));
  const link = (c) => `<a href="/app/card?id=${Number(c.id)}">${c.quarantined && c.from_owner !== me ? HELD : esc(oneLine(c.title))}</a>`;
  const line = {
    documents: (c) => `${link(c)}<small>${by(c.from_owner)}${fileNames(c) && !(c.quarantined && c.from_owner !== me) ? `, ${esc(fileNames(c))}` : ""}</small>`,
    decisions: (c) => `${c.decisions.map((d) => `<p>${esc(oneLine(d))}</p>`).join("")}<small>${by(c.from_owner)} di ${link(c)}</small>`,
    activity: (e) => sentence(e, me),
  }[tab];
  let day = "";
  let list = "";
  for (const it of items) {
    const at = it.at || it.created_at;
    const d = cal.day(at);
    if (d !== day) {
      list += `${day ? "</ul>" : ""}<h2 class="day">${d}</h2><ul class="rows log">`;
      day = d;
    }
    list += `<li><span class="body">${line(it)}</span><span class="at">${cal.hour(at)}</span></li>`;
  }
  if (day) list += "</ul>";
  const none = query ? `Tidak ada yang cocok dengan “${esc(query)}”.` : before ? "Tidak ada yang lebih lama." : NONE[tab];
  const pages = [before != null && `<a href="${esc(archiveUrl(id, { tab, q: query }))}">Terbaru</a>`, next != null && `<a href="${esc(archiveUrl(id, { tab, q: query, before: next }))}">Lebih lama</a>`].filter(Boolean);
  return app(me, `Arsip ${g.title}`, {
    data,
    current: `p:${id}`,
    main: `${bar(`<h1>Arsip ${esc(g.title)}</h1>`, `<a class="link" href="/app/export?p=${id}" download>Unduh semua</a>`, groupUrl(id))}<div class="scroll"><div class="col"><form action="/app/archive" class="inrow" role="search"><input type="hidden" name="p" value="${id}"><input type="hidden" name="tab" value="${tab}"><input type="search" name="q" value="${esc(query)}" maxlength="100" placeholder="Cari di arsip" aria-label="Cari di arsip" autocomplete="off"><button class="quiet">Cari</button></form>
<nav class="tabs" aria-label="Isi arsip">${Object.entries(TABS).map(([k, v]) => `<a href="${esc(archiveUrl(id, { tab: k, q: query }))}"${k === tab ? ' aria-current="page"' : ""}>${v}</a>`).join("")}</nav>
${list || `<p class="none">${none}</p>`}${pages.length ? `<p class="older">${pages.join("")}</p>` : ""}</div></div>`,
  });
}

export async function exportPage(env, me, p) {
  const id = pid(p);
  const g = await find(env, me, id);
  if (!g) throw new HttpError(404, "Grup tidak ditemukan.");
  return new Response(await proj.exportProject(env, me, id), {
    headers: { ...SEC, "content-type": "text/markdown; charset=utf-8", "content-disposition": `attachment; filename="arsip-${g.slug.replace(/[^a-z0-9._-]/g, "")}.md"`, "cache-control": "no-store" },
  });
}
