// Akun, undangan, koneksi, sesi web, dan notifikasi. Dipakai CLI (/api/*) dan halaman web.

import { signal } from "./signal.js";
import { HttpError, LIMITS, NAME_RE, RESERVED, clientIp, isoIn, json, nowIso, randomB64url, readLimited, sha256B64url, sha256Hex } from "./lib.js";
import { oneLine } from "./safety.js";
import * as projects from "./projects.js";
import { QUARANTINED, RECEIVED, UNREAD } from "./visibility.js";

const newEpoch = () => randomB64url(16);
const newToken = (name) => `relay_${name.replace(/[^a-z0-9]/g, "").slice(0, 8)}_${randomB64url(32)}`;

// ---------- autentikasi ----------

export async function authenticateToken(request, env) {
  const m = (request.headers.get("authorization") || "").match(/^Bearer\s+(relay_\S{20,190})$/i);
  if (!m) return null;
  // Kunci akun, atau kunci satu komputer dari login terminal.
  const row = await env.DB.prepare(
    `SELECT name, epoch FROM users WHERE token_hash = ?1
     UNION ALL SELECT u.name, u.epoch FROM devices d JOIN users u ON u.name = d.name AND u.epoch = d.epoch WHERE d.token_hash = ?1 LIMIT 1`
  )
    .bind(await sha256Hex(m[1]))
    .first();
  return row ? { owner: row.name, epoch: row.epoch, via: "cli", canWrite: true } : null;
}

// Izin OAuth hanya berlaku selama akunnya ada dan tokennya belum dirotasi.
export async function authenticateProps(env, props, scope) {
  if (!props?.name || !props?.epoch) return null;
  const row = await env.DB.prepare("SELECT 1 AS ok FROM users WHERE name = ? AND epoch = ?").bind(props.name, props.epoch).first();
  return row ? { owner: props.name, epoch: props.epoch, via: "oauth", canWrite: scope.includes("relay:write") } : null;
}

// ---------- pendaftaran ----------

export function nameArg(v) {
  if (typeof v !== "string" || !NAME_RE.test(v)) {
    throw new HttpError(400, "Nama harus 2-24 karakter: huruf kecil, angka, - atau _, diawali huruf.");
  }
  return v;
}

const normInvite = (v) => (typeof v === "string" ? v.trim().slice(0, 100) : "");

export async function signup(request, env, { name: rawName, invite: rawInvite }) {
  const name = nameArg(rawName);
  if (RESERVED.has(name)) throw new HttpError(400, `Nama '${name}' tidak bisa dipakai.`);

  const ipHash = await sha256Hex(`${clientIp(request)}|agent-relay`);
  const rate = await env.DB.prepare("SELECT sum(created_at > ?) AS hour, count(*) AS day FROM users WHERE ip_hash = ? AND created_at > ?")
    .bind(isoIn(-3600e3), ipHash, isoIn(-86400e3))
    .first();
  if ((rate.hour || 0) >= (Number(env.SIGNUP_PER_HOUR) || LIMITS.signupPerHour) || (rate.day || 0) >= (Number(env.SIGNUP_PER_DAY) || LIMITS.signupPerDay)) {
    throw new HttpError(429, "Terlalu banyak pendaftaran dari jaringan ini. Coba lagi nanti.");
  }

  // Tanpa undangan hanya boleh kalau mode dibuka, atau untuk akun pertama di server baru.
  const invite = normInvite(rawInvite);
  let codeHash = null;
  let inviter = null;
  if (invite) {
    codeHash = await sha256Hex(invite);
    const row = await env.DB.prepare(
      "SELECT i.created_by FROM invites i JOIN users u ON u.name = i.created_by WHERE i.code_hash = ? AND i.used_by IS NULL AND i.expires_at > ?"
    )
      .bind(codeHash, nowIso())
      .first();
    if (!row) throw new HttpError(403, "Undangan tidak valid, sudah dipakai, atau kedaluwarsa. Minta undangan baru.");
    inviter = row.created_by;
  } else if (env.SIGNUP_MODE !== "open" && (await env.DB.prepare("SELECT 1 FROM users LIMIT 1").first())) {
    throw new HttpError(403, "Pendaftaran butuh undangan. Minta teman yang sudah terdaftar membuat undangan.");
  }

  const taken = await env.DB.prepare("SELECT 1 FROM users WHERE name = ?1 UNION ALL SELECT 1 FROM retired_names WHERE name = ?1").bind(name).first();
  if (taken) throw new HttpError(409, `Nama '${name}' sudah dipakai. Pilih nama lain.`);

  const token = newToken(name);
  const epoch = newEpoch();
  const now = nowIso();
  const insertArgs = [name, await sha256Hex(token), ipHash, epoch];
  const batch = [];
  if (codeHash) {
    // Klaim undangan dan buat akun dalam satu transaksi, jadi satu undangan tidak bisa dipakai dua kali.
    batch.push(
      env.DB.prepare("UPDATE invites SET used_by = ?, used_at = ? WHERE code_hash = ? AND used_by IS NULL AND expires_at > ?").bind(name, now, codeHash, now),
      env.DB.prepare(
        "INSERT INTO users (name, token_hash, ip_hash, epoch) SELECT ?, ?, ?, ? WHERE EXISTS (SELECT 1 FROM invites WHERE code_hash = ? AND used_by = ? AND used_at = ?)"
      ).bind(...insertArgs, codeHash, name, now)
    );
    const [a, b] = pair(name, inviter);
    // Pengundang memberi kode, yang diundang memakainya: kedua pihak sudah setuju terhubung.
    batch.push(
      env.DB.prepare(
        "INSERT OR IGNORE INTO links (a, b, requested_by, status, created_at, accepted_at) SELECT ?, ?, ?, 'accepted', ?, ? WHERE EXISTS (SELECT 1 FROM users WHERE name = ? AND epoch = ?)"
      ).bind(a, b, inviter, now, now, name, epoch)
    );
  } else {
    batch.push(env.DB.prepare("INSERT INTO users (name, token_hash, ip_hash, epoch) VALUES (?,?,?,?)").bind(...insertArgs));
  }
  let res;
  try {
    res = await env.DB.batch(batch);
  } catch (e) {
    if (String(e.message || e).includes("UNIQUE")) throw new HttpError(409, `Nama '${name}' sudah dipakai. Pilih nama lain.`);
    throw e;
  }
  if (!res[codeHash ? 1 : 0].meta.changes) throw new HttpError(403, "Undangan baru saja dipakai orang lain. Minta undangan baru.");
  if (inviter) await signal(env, [inviter]);
  return { name, token, epoch, inviter };
}

export async function createInvite(env, me) {
  const open = await env.DB.prepare("SELECT count(*) AS n FROM invites WHERE created_by = ? AND used_by IS NULL AND expires_at > ?").bind(me, nowIso()).first();
  if (open.n >= LIMITS.invitesOpen) throw new HttpError(429, "Terlalu banyak undangan yang belum dipakai.");
  const code = `inv_${randomB64url(18)}`;
  const expires_at = isoIn(LIMITS.inviteDays * 86400e3);
  await env.DB.prepare("INSERT INTO invites (code_hash, created_by, expires_at) VALUES (?,?,?)").bind(await sha256Hex(code), me, expires_at).run();
  return { code, expires_at, url: `${env.PUBLIC_URL}/join#${code}` };
}

// ---------- sesi web ----------

const COOKIE = "__Host-relay_session";
const SESSION_DAYS = 14;

export async function createSession(env, name, epoch) {
  const id = randomB64url(32);
  await env.DB.prepare("INSERT INTO web_sessions (id_hash, name, epoch, expires_at) VALUES (?,?,?,?)")
    .bind(await sha256Hex(id), name, epoch, isoIn(SESSION_DAYS * 86400e3))
    .run();
  return `${COOKIE}=${id}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}`;
}

const sessionId = (request) => (request.headers.get("cookie") || "").match(/(?:^|;\s*)__Host-relay_session=([A-Za-z0-9_-]{43})(?:;|$)/)?.[1];

export async function authenticateSession(request, env) {
  const id = sessionId(request);
  if (!id) return null;
  const row = await env.DB.prepare(
    "SELECT u.name, u.epoch FROM web_sessions s JOIN users u ON u.name = s.name AND u.epoch = s.epoch WHERE s.id_hash = ? AND s.expires_at > ?"
  )
    .bind(await sha256Hex(id), nowIso())
    .first();
  return row ? { owner: row.name, epoch: row.epoch, via: "web", canWrite: true } : null;
}

export async function endSession(request, env) {
  const id = sessionId(request);
  if (id) await env.DB.prepare("DELETE FROM web_sessions WHERE id_hash = ?").bind(await sha256Hex(id)).run();
  return `${COOKIE}=; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=0`;
}

export async function createLoginCode(env, auth) {
  const code = `login_${randomB64url(24)}`;
  await env.DB.prepare("INSERT INTO login_codes (code_hash, name, epoch, expires_at) VALUES (?,?,?,?)")
    .bind(await sha256Hex(code), auth.owner, auth.epoch, isoIn(5 * 60e3))
    .run();
  // Kode di fragment (#), jadi tidak masuk log server atau header Referer.
  return { url: `${env.PUBLIC_URL}/login#${code}`, expires_in: 300 };
}

export async function redeemLogin(env, secret) {
  const s = typeof secret === "string" ? secret.trim().slice(0, 200) : "";
  if (!s) return null;
  const hash = await sha256Hex(s);
  if (s.startsWith("relay_")) return env.DB.prepare("SELECT name, epoch FROM users WHERE token_hash = ?").bind(hash).first();
  const row = await env.DB.prepare("DELETE FROM login_codes WHERE code_hash = ? AND expires_at > ? RETURNING name, epoch").bind(hash, nowIso()).first();
  if (!row) return null;
  return env.DB.prepare("SELECT name, epoch FROM users WHERE name = ? AND epoch = ?").bind(row.name, row.epoch).first();
}

// ---------- login terminal lewat browser ----------
//
// Terminal membuka /cli dengan challenge miliknya, pemilik akun menekan Izinkan, lalu kodenya dikirim ke 127.0.0.1.
// Kode tanpa verifier yang cocok tidak berguna, jadi tautan /cli buatan orang lain tidak bisa mencuri akses.

export function deviceRequest(q) {
  const port = Number(q.get("port"));
  const state = q.get("state") || "";
  const challenge = q.get("challenge") || "";
  if (!Number.isInteger(port) || port < 1024 || port > 65535 || !/^[\w-]{20,64}$/.test(state) || !/^[\w-]{43}$/.test(challenge)) throw new HttpError(400, "Tautan login ini tidak lengkap. Jalankan lagi perintah login di terminal.");
  return { port, state, challenge, label: oneLine(q.get("label") || "").slice(0, 40) || "Komputer" };
}

export async function approveDevice(env, auth, { challenge, label }) {
  const n = await env.DB.prepare("SELECT count(*) AS n FROM devices WHERE name = ? AND epoch = ?").bind(auth.owner, auth.epoch).first();
  if (n.n >= LIMITS.devices) throw new HttpError(429, "Terlalu banyak komputer yang terhubung. Cabut yang tidak dipakai di Pengaturan, lalu ulangi.");
  const code = `cli_${randomB64url(32)}`;
  await env.DB.prepare("INSERT INTO device_codes (code_hash, name, epoch, challenge, label, expires_at) VALUES (?,?,?,?,?,?)")
    .bind(await sha256Hex(code), auth.owner, auth.epoch, challenge, label, isoIn(2 * 60e3))
    .run();
  return code;
}

export async function redeemDevice(request, env) {
  let body;
  try {
    body = JSON.parse(await readLimited(request, 4096));
  } catch (e) {
    if (e instanceof HttpError) throw e;
  }
  const bad = () => new HttpError(400, "Kode login tidak valid atau kedaluwarsa. Jalankan lagi perintah login.");
  if (typeof body?.code !== "string" || typeof body.verifier !== "string" || !/^[\w-]{43,128}$/.test(body.verifier)) throw bad();
  // Kode dihapus lebih dulu, jadi hanya sekali pakai walau verifier-nya salah.
  const row = await env.DB.prepare("DELETE FROM device_codes WHERE code_hash = ? AND expires_at > ? RETURNING name, epoch, challenge, label").bind(await sha256Hex(body.code), nowIso()).first();
  if (!row || (await sha256B64url(body.verifier)) !== row.challenge) throw bad();
  const token = newToken(row.name);
  const r = await env.DB.prepare("INSERT INTO devices (token_hash, name, epoch, label, created_at) SELECT ?, name, epoch, ?, ? FROM users WHERE name = ? AND epoch = ?")
    .bind(await sha256Hex(token), row.label, nowIso(), row.name, row.epoch)
    .run();
  if (!r.meta.changes) throw bad();
  return { name: row.name, token, url: `${env.PUBLIC_URL}/mcp` };
}

export const listDevices = async (env, me) => (await env.DB.prepare("SELECT id, label, created_at FROM devices WHERE name = ? ORDER BY id DESC").bind(me).all()).results;
export const revokeDevice = (env, me, id) => env.DB.prepare("DELETE FROM devices WHERE id = ? AND name = ?").bind(id, me).run();

// Token baru; token lama, semua sesi web, semua komputer, dan semua izin OAuth langsung mati.
export async function rotateToken(env, me) {
  const token = newToken(me);
  const epoch = newEpoch();
  await env.DB.batch([
    env.DB.prepare("UPDATE users SET token_hash = ?, epoch = ? WHERE name = ?").bind(await sha256Hex(token), epoch, me),
    env.DB.prepare("DELETE FROM web_sessions WHERE name = ?").bind(me),
    env.DB.prepare("DELETE FROM login_codes WHERE name = ?").bind(me),
    env.DB.prepare("DELETE FROM devices WHERE name = ?").bind(me),
    env.DB.prepare("DELETE FROM device_codes WHERE name = ?").bind(me),
    env.DB.prepare("DELETE FROM invites WHERE created_by = ? AND used_by IS NULL").bind(me),
  ]);
  return { name: me, token, epoch };
}

export async function deleteAccount(env, me, confirm) {
  if (confirm !== me) throw new HttpError(400, "Ketik namamu persis untuk menghapus akun.");
  const mates = (await projects.myProjects(env, me)).flatMap((p) => p.members.map((m) => m.name));
  // Kartu project dan catatan bacanya tetap ada demi audit; kartu pribadi dihapus.
  const mine = "(SELECT id FROM handoffs WHERE from_owner = ?1 AND project_id IS NULL)";
  const group = "(SELECT id FROM handoffs WHERE project_id IS NOT NULL)";
  await env.DB.batch([
    env.DB.prepare(`DELETE FROM reads WHERE (reader = ?1 AND handoff_id NOT IN ${group}) OR handoff_id IN ${mine}`).bind(me),
    env.DB.prepare(`DELETE FROM releases WHERE reader = ?1 OR handoff_id IN ${mine}`).bind(me),
    env.DB.prepare("DELETE FROM handoffs WHERE from_owner = ? AND project_id IS NULL").bind(me),
    env.DB.prepare("DELETE FROM context WHERE owner = ?").bind(me),
    env.DB.prepare("DELETE FROM context_history WHERE owner = ?").bind(me),
    env.DB.prepare(`DELETE FROM search_idx WHERE owner = ? AND NOT (ref_kind = 'handoff' AND CAST(ref_id AS INTEGER) IN ${group})`).bind(me),
    ...projects.leaveStatements(env, me),
    env.DB.prepare("DELETE FROM links WHERE a = ? OR b = ?").bind(me, me),
    env.DB.prepare("DELETE FROM invites WHERE created_by = ?").bind(me),
    env.DB.prepare("DELETE FROM seen WHERE name = ?1 OR chat = ?1").bind(me),
    env.DB.prepare("DELETE FROM web_sessions WHERE name = ?").bind(me),
    env.DB.prepare("DELETE FROM login_codes WHERE name = ?").bind(me),
    env.DB.prepare("DELETE FROM devices WHERE name = ?").bind(me),
    env.DB.prepare("DELETE FROM device_codes WHERE name = ?").bind(me),
    env.DB.prepare("DELETE FROM users WHERE name = ?").bind(me),
    env.DB.prepare("INSERT OR IGNORE INTO retired_names (name) VALUES (?)").bind(me),
  ]);
  await signal(env, mates);
  return { status: "deleted", name: me };
}

// ---------- koneksi ----------

const pair = (x, y) => (x < y ? [x, y] : [y, x]);

// Kode pasangan: sama di kedua sisi, untuk dicocokkan lewat chat supaya tidak tertipu nama palsu.
async function pairCode(a, b, createdAt) {
  const h = await sha256Hex(`${a}|${b}|${createdAt}`);
  const s = String(parseInt(h.slice(0, 8), 16) % 1000000).padStart(6, "0");
  return `${s.slice(0, 3)} ${s.slice(3)}`;
}

export async function peersOf(env, me) {
  const { results } = await env.DB.prepare(
    "SELECT CASE WHEN a = ?1 THEN b ELSE a END AS peer FROM links WHERE (a = ?1 OR b = ?1) AND status = 'accepted' ORDER BY peer"
  )
    .bind(me)
    .all();
  return results.map((r) => r.peer);
}

export async function describeLinks(env, me) {
  const { results } = await env.DB.prepare("SELECT * FROM links WHERE a = ?1 OR b = ?1 ORDER BY created_at").bind(me).all();
  const out = { connected: [], incoming: [], outgoing: [] };
  for (const l of results) {
    const item = { name: l.a === me ? l.b : l.a, code: await pairCode(l.a, l.b, l.created_at), since: l.accepted_at || l.created_at };
    if (l.status === "accepted") out.connected.push(item);
    else if (l.requested_by === me) out.outgoing.push(item);
    else out.incoming.push(item);
  }
  return out;
}

export async function people(env, me) {
  const { results } = await env.DB.prepare("SELECT name FROM users WHERE name <> ? ORDER BY created_at DESC LIMIT 200").bind(me).all();
  const links = await describeLinks(env, me);
  const status = new Map();
  for (const k of ["connected", "incoming", "outgoing"]) for (const i of links[k]) status.set(i.name, k);
  return results.map((r) => ({ name: r.name, status: status.get(r.name) || "none" }));
}

export async function connect(env, me, rawOther) {
  const other = nameArg(rawOther);
  if (other === me) throw new HttpError(400, "Tidak bisa terhubung dengan diri sendiri.");
  if (!(await env.DB.prepare("SELECT 1 FROM users WHERE name = ?").bind(other).first())) {
    throw new HttpError(404, `Belum ada yang mendaftar dengan nama '${other}'.`);
  }
  const [a, b] = pair(me, other);
  const cur = await env.DB.prepare("SELECT * FROM links WHERE a = ? AND b = ?").bind(a, b).first();
  if (cur) {
    const code = await pairCode(a, b, cur.created_at);
    if (cur.status === "accepted") return { status: "connected", name: other, code };
    if (cur.requested_by === me) return { status: "outgoing", name: other, code };
    return accept(env, me, other);
  }
  const counts = await env.DB.prepare("SELECT count(*) AS total, sum(status = 'pending' AND requested_by = ?1) AS pending FROM links WHERE a = ?1 OR b = ?1")
    .bind(me)
    .first();
  if ((counts.pending || 0) >= LIMITS.pendingOut) throw new HttpError(429, "Terlalu banyak permintaan yang belum diterima.");
  if (counts.total >= LIMITS.links) throw new HttpError(429, "Batas jumlah koneksi tercapai.");
  const createdAt = nowIso();
  await env.DB.prepare("INSERT OR IGNORE INTO links (a, b, requested_by, status, created_at) VALUES (?,?,?,'pending',?)").bind(a, b, me, createdAt).run();
  await signal(env, [me, other]);
  return { status: "outgoing", name: other, code: await pairCode(a, b, createdAt), created: true };
}

export async function accept(env, me, rawOther) {
  const other = nameArg(rawOther);
  const [a, b] = pair(me, other);
  const r = await env.DB.prepare(
    "UPDATE links SET status = 'accepted', accepted_at = ? WHERE a = ? AND b = ? AND status = 'pending' AND requested_by = ? RETURNING created_at"
  )
    .bind(nowIso(), a, b, other)
    .first();
  if (!r) throw new HttpError(404, `Tidak ada permintaan dari '${other}'.`);
  await signal(env, [me, other]);
  return { status: "connected", name: other, code: await pairCode(a, b, r.created_at) };
}

export async function unlink(env, me, rawOther, onlyIncoming) {
  const other = nameArg(rawOther);
  const [a, b] = pair(me, other);
  const res = onlyIncoming
    ? await env.DB.prepare("DELETE FROM links WHERE a = ? AND b = ? AND status = 'pending' AND requested_by = ?").bind(a, b, other).run()
    : await env.DB.prepare("DELETE FROM links WHERE a = ? AND b = ?").bind(a, b).run();
  if (!res.meta.changes) throw new HttpError(404, `Tidak ada koneksi atau permintaan dengan '${other}'.`);
  await signal(env, [me, other]);
  return { status: "removed", name: other };
}

// ---------- notifikasi ----------

// Hanya Slack dan Discord: URL bebas akan membuat server ini bisa disuruh memanggil alamat mana pun.
export function checkWebhook(raw) {
  if (!raw) return null;
  let u;
  try {
    u = new URL(String(raw).trim());
  } catch {
    throw new HttpError(400, "URL webhook tidak valid.");
  }
  const okHost =
    (u.hostname === "hooks.slack.com" && u.pathname.startsWith("/services/")) ||
    (["discord.com", "discordapp.com"].includes(u.hostname) && u.pathname.startsWith("/api/webhooks/"));
  if (u.protocol !== "https:" || u.port || u.username || u.password || !okHost || u.href.length > 400) {
    throw new HttpError(400, "Webhook harus dari Slack (hooks.slack.com/services/...) atau Discord (discord.com/api/webhooks/...).");
  }
  return u.href;
}

export async function setWebhook(env, me, raw) {
  const url = checkWebhook(raw);
  await env.DB.prepare("UPDATE users SET webhook = ? WHERE name = ?").bind(url, me).run();
  return { webhook: Boolean(url) };
}

// Hanya metadata dari server. Isi kartu tidak pernah keluar lewat notifikasi.
export async function notify(env, from, recipients, id, kind, group) {
  if (!recipients.length) return;
  const { results } = await env.DB.prepare(`SELECT webhook FROM users WHERE webhook IS NOT NULL AND name IN (${recipients.map(() => "?").join(",")}) LIMIT 40`)
    .bind(...recipients)
    .all();
  const what = kind === "question" ? "pertanyaan" : kind === "answer" ? "jawaban" : "kartu";
  const text = `agent-relay: ${what} baru #${id} dari ${from}${group ? ` di project ${group}` : ""}. Minta agent-mu "cek inbox relay" atau buka ${env.PUBLIC_URL}/app`;
  await Promise.allSettled(
    results.map(async ({ webhook }) => {
      const discord = !webhook.startsWith("https://hooks.slack.com/");
      const res = await fetch(webhook, {
        method: "POST",
        redirect: "manual",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(discord ? { content: text, allowed_mentions: { parse: [] } } : { text }),
        signal: AbortSignal.timeout(5000),
      });
      await res.body?.cancel();
      if (!res.ok) console.warn(JSON.stringify({ event: "webhook_failed", status: res.status }));
    })
  );
}

// Ringkasan tanpa teks buatan orang lain, aman dimasukkan otomatis ke awal sesi agent.
export async function digest(env, me) {
  const { results } = await env.DB.prepare(
    `SELECT h.id, h.kind, h.from_owner, h.project, h.created_at, ${QUARANTINED} AS quarantined
     FROM handoffs h WHERE h.from_owner <> ?1 AND ${RECEIVED} AND ${UNREAD}
     ORDER BY h.id DESC LIMIT 20`
  )
    .bind(me)
    .all();
  return { unread: results.map((r) => ({ ...r, quarantined: Boolean(r.quarantined) })) };
}

// ---------- rute /signup dan /api/* ----------

async function readJson(request) {
  if (request.method !== "POST") throw new HttpError(405, "Pakai POST.");
  if (!/^application\/json\b/i.test(request.headers.get("content-type") || "")) throw new HttpError(415, "Content-Type harus application/json.");
  const raw = await readLimited(request, 4096);
  let v;
  try {
    v = JSON.parse(raw || "{}");
  } catch {
    v = null;
  }
  if (!v || typeof v !== "object" || Array.isArray(v)) throw new HttpError(400, "Body harus JSON object.");
  return v;
}

export async function handleSignup(request, env) {
  const { name, token } = await signup(request, env, await readJson(request));
  return json({ name, token, url: `${env.PUBLIC_URL}/mcp` }, 201);
}

export async function handleApi(request, env, auth, path) {
  const me = auth.owner;
  if (path === "/api/me") return json({ name: me, url: `${env.PUBLIC_URL}/mcp`, ...(await describeLinks(env, me)) });
  if (path === "/api/people") return json({ people: await people(env, me) });
  if (path === "/api/digest") return json(await digest(env, me));
  if (path === "/api/projects") return json({ projects: await projects.myProjects(env, me) });

  const body = await readJson(request);
  switch (path) {
    case "/api/connect": {
      const { created, ...r } = await connect(env, me, body.name);
      return json(r, created ? 201 : 200);
    }
    case "/api/accept":
      return json(await accept(env, me, body.name));
    case "/api/reject":
      return json(await unlink(env, me, body.name, true));
    case "/api/disconnect":
      return json(await unlink(env, me, body.name, false));
    case "/api/invite":
      return json(await createInvite(env, me), 201);
    case "/api/login-code":
      return json(await createLoginCode(env, auth), 201);
    // Komputer ini login ulang: kunci lamanya dimatikan. Kunci akun tidak tersentuh.
    case "/api/end-device": {
      const token = (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
      const r = await env.DB.prepare("DELETE FROM devices WHERE token_hash = ? AND name = ?").bind(await sha256Hex(token), me).run();
      return json({ ended: r.meta.changes > 0 });
    }
    case "/api/rotate-token": {
      const { name, token } = await rotateToken(env, me);
      return json({ name, token });
    }
    case "/api/webhook":
      return json(await setWebhook(env, me, body.url));
    case "/api/projects/create":
      return json(await projects.createProject(env, me, body), 201);
    case "/api/projects/add":
      return json(await projects.addMember(env, me, body.id, body.name));
    case "/api/projects/remove":
      return json(await projects.removeMember(env, me, body.id, body.name));
    case "/api/projects/leave":
      return json(await projects.leaveProject(env, me, body.id));
    case "/api/projects/archive":
      return json(await projects.archiveProject(env, me, body.id));
    case "/api/projects/reopen":
      return json(await projects.reopenProject(env, me, body.id));
    case "/api/projects/close-question":
      return json(await projects.closeQuestion(env, me, body.card));
    case "/api/delete-account":
      return json(await deleteAccount(env, me, body.confirm));
  }
  throw new HttpError(404, "Tidak ditemukan.");
}
