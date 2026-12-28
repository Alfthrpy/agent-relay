#!/usr/bin/env node
// agent-relay CLI. Satu perintah untuk daftar, pasang ke agent coding, dan atur koneksi.
// Tanpa dependency. Token hanya disimpan di ~/.agent-relay/config.json dan config agent, tidak pernah dicetak.
//
//   npx -y --allow-git=root github:Alfthrpy/agent-relay            wizard (pertama kali) atau menu
//   npx -y --allow-git=root github:Alfthrpy/agent-relay help       semua perintah

import { createHash, randomBytes } from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import readline from "node:readline";
import { spawn, spawnSync } from "node:child_process";

const DEFAULT_URL = "https://agent-relay.alfthr378.workers.dev";
const SERVER_KEY = "agent-relay";
const CMD = "npx -y --allow-git=root github:Alfthrpy/agent-relay";

const HOME = os.homedir();
const CONF_DIR = path.join(HOME, ".agent-relay");
const CONF_FILE = path.join(CONF_DIR, "config.json");
const IS_WIN = process.platform === "win32";

// ---------- argumen ----------

function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const [k, v] = a.slice(2).split("=", 2);
      if (v !== undefined) out[k] = v;
      else if (argv[i + 1] && !argv[i + 1].startsWith("--")) out[k] = argv[++i];
      else out[k] = true;
    } else out._.push(a);
  }
  return out;
}

const args = parseArgs(process.argv.slice(2));
const list = (v) => (typeof v === "string" ? v.split(",").map((s) => s.trim()).filter(Boolean) : []);

// ---------- tampilan ----------

const useColor = process.stdout.isTTY && !process.env.NO_COLOR;
const c = (code) => (s) => (useColor ? `\x1b[${code}m${s}\x1b[0m` : String(s));
const bold = c(1);
const dim = c(2);
const green = c(32);
const yellow = c(33);
const red = c(31);
const say = (s = "") => console.log(s);
const ok = (s) => say(`${green("✓")} ${s}`);
const warn = (s) => say(`${yellow("!")} ${s}`);
const fail = (s) => say(`${red("✗")} ${s}`);

// ---------- input (jalan juga kalau dijalankan agent tanpa keyboard) ----------

let rl;
const lines = [];
let waiting = null;
let inputClosed = false;

function initInput() {
  if (rl) return;
  rl = readline.createInterface({ input: process.stdin, terminal: false });
  rl.on("line", (l) => (waiting ? (waiting(l), (waiting = null)) : lines.push(l)));
  rl.on("close", () => {
    inputClosed = true;
    if (waiting) waiting(null), (waiting = null);
  });
}

// Tanpa input (stdin tertutup), pertanyaan memakai jawaban default.
async function ask(question, def = "") {
  initInput();
  process.stdout.write(`${question}${def ? dim(` [${def}]`) : ""}: `);
  let line;
  if (lines.length) line = lines.shift();
  else if (inputClosed) line = null;
  else line = await new Promise((r) => (waiting = r));
  if (line === null) {
    process.stdout.write("\n");
    return def;
  }
  if (!process.stdin.isTTY) process.stdout.write(line + "\n");
  return line.trim() || def;
}

async function yesNo(question, def = false) {
  const a = (await ask(`${question} (y/n)`, def ? "y" : "n")).toLowerCase();
  return a === "y" || a === "ya" || a === "yes";
}

// ---------- config lokal ----------

function readConfig() {
  try {
    return JSON.parse(fs.readFileSync(CONF_FILE, "utf8"));
  } catch {
    return null;
  }
}

function writePrivate(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.tmp-${process.pid}`;
  fs.writeFileSync(tmp, text, { mode: 0o600 });
  fs.renameSync(tmp, file);
  try {
    fs.chmodSync(file, 0o600);
  } catch {
    // Windows tidak mengenal mode ini
  }
}

const saveConfig = (cfg) => writePrivate(CONF_FILE, JSON.stringify(cfg, null, 2) + "\n");

// ---------- server ----------

async function call(cfg, pathname, body) {
  const base = cfg?.server || args.url || process.env.AGENT_RELAY_URL || DEFAULT_URL;
  const headers = { "content-type": "application/json" };
  if (cfg?.token) headers.authorization = `Bearer ${cfg.token}`;
  let res;
  try {
    res = await fetch(base.replace(/\/+$/, "") + pathname, {
      method: body === undefined ? "GET" : "POST",
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (e) {
    throw new Error(`Tidak bisa menghubungi ${base}: ${e.cause?.code || e.message}`);
  }
  let data;
  try {
    data = await res.json();
  } catch {
    data = {};
  }
  if (!res.ok) throw new Error(data.error || `Server membalas ${res.status}`);
  return data;
}

// ---------- agent coding ----------

function which(cmd) {
  const exts = IS_WIN ? (process.env.PATHEXT || ".EXE;.CMD;.BAT").split(";") : [""];
  for (const dir of (process.env.PATH || "").split(path.delimiter)) {
    for (const ext of exts) {
      const p = path.join(dir, cmd + ext);
      try {
        if (fs.statSync(p).isFile()) return p;
      } catch {
        // lanjut
      }
    }
  }
  return null;
}

const exists = (p) => fs.existsSync(p);

function mergeJsonFile(file, key, name, value) {
  let cur = {};
  if (exists(file)) {
    const raw = fs.readFileSync(file, "utf8");
    if (raw.trim()) {
      try {
        cur = JSON.parse(raw);
      } catch {
        throw new Error(`${file} berisi komentar atau bukan JSON murni, jadi tidak saya ubah otomatis`);
      }
    }
  }
  if (!cur[key] || typeof cur[key] !== "object") cur[key] = {};
  if (value === undefined) delete cur[key][name];
  else cur[key][name] = value;
  writePrivate(file, JSON.stringify(cur, null, 2) + "\n");
}

// ---------- hook awal sesi Claude Code ----------

const HOOK_FILE = path.join(CONF_DIR, "hook.mjs");
const CLAUDE_SETTINGS = path.join(HOME, ".claude", "settings.json");

// Hook hanya mencetak metadata dari server (nomor kartu dan nama pengirim), tidak pernah isi kartu,
// jadi teks orang lain tidak masuk ke sesi agent tanpa diminta.
const HOOK_SOURCE = `import fs from "node:fs";
import os from "node:os";
import path from "node:path";
try {
  const cfg = JSON.parse(fs.readFileSync(path.join(os.homedir(), ".agent-relay", "config.json"), "utf8"));
  const res = await fetch(cfg.server + "/api/digest", { headers: { authorization: "Bearer " + cfg.token }, signal: AbortSignal.timeout(4000) });
  if (res.ok) {
    const { unread } = await res.json();
    const safe = (v) => String(v ?? "").replace(/[^a-z0-9._-]/g, "").slice(0, 64);
    const ready = unread.filter((u) => !u.quarantined);
    const held = unread.length - ready.length;
    if (ready.length) {
      const items = ready.map((u) => "#" + Number(u.id) + " dari " + safe(u.from_owner) + (u.project ? " [" + safe(u.project) + "]" : ""));
      console.log("agent-relay: " + ready.length + " kartu belum dibaca: " + items.join(", ") + ". Pakai tool handoff_inbox kalau relevan dengan tugas pemilikmu.");
    }
    if (held) console.log("agent-relay: " + held + " kartu dikarantina dan menunggu ditinjau pemilikmu di halaman web relay.");
  }
} catch {
  // Relay mati atau belum terpasang tidak boleh mengganggu sesi.
}
`;

function editClaudeHook(add) {
  let cur = {};
  if (exists(CLAUDE_SETTINGS)) {
    const raw = fs.readFileSync(CLAUDE_SETTINGS, "utf8");
    if (raw.trim()) cur = JSON.parse(raw);
  } else if (!add) return;
  const list = Array.isArray(cur.hooks?.SessionStart) ? cur.hooks.SessionStart : [];
  const isOurs = (h) => typeof h?.command === "string" && /[\\/]\.agent-relay[\\/]hook\.mjs/.test(h.command);
  // Buang hanya hook milik relay; hook lain di grup yang sama tetap ada.
  const kept = list
    .map((g) => (g?.hooks?.some?.(isOurs) ? { ...g, hooks: g.hooks.filter((h) => !isOurs(h)) } : g))
    .filter((g) => !Array.isArray(g?.hooks) || g.hooks.length);
  if (add) {
    writePrivate(HOOK_FILE, HOOK_SOURCE);
    kept.push({ matcher: "startup|resume|clear", hooks: [{ type: "command", command: `node "${HOOK_FILE.replace(/\\/g, "/")}"`, timeout: 10 }] });
  }
  cur.hooks = { ...cur.hooks, SessionStart: kept };
  if (!kept.length) delete cur.hooks.SessionStart;
  if (!Object.keys(cur.hooks).length) delete cur.hooks;
  writeKeepMode(CLAUDE_SETTINGS, JSON.stringify(cur, null, 2) + "\n");
  if (!add) fs.rmSync(HOOK_FILE, { force: true });
}

function writeKeepMode(file, text) {
  const mode = exists(file) ? fs.statSync(file).mode & 0o777 : 0o600;
  writePrivate(file, text);
  if (!IS_WIN) fs.chmodSync(file, mode);
}

const AGENTS = [
  {
    id: "claude",
    label: "Claude Code",
    detect: () => Boolean(which("claude")) || exists(path.join(HOME, ".claude.json")) || exists(path.join(HOME, ".claude")),
    install(url, token) {
      const entry = { type: "http", url, headers: { Authorization: `Bearer ${token}` } };
      if (!args["no-hook"]) {
        try {
          editClaudeHook(true);
          ok("Claude Code: pemberitahuan kartu baru di awal sesi terpasang (~/.claude/settings.json)");
        } catch (e) {
          warn(`Claude Code: hook awal sesi tidak dipasang (${e.message})`);
        }
      }
      const bin = !IS_WIN && which("claude");
      if (bin) {
        spawnSync(bin, ["mcp", "remove", SERVER_KEY, "--scope", "user"], { stdio: "ignore" });
        const r = spawnSync(bin, ["mcp", "add-json", SERVER_KEY, "--scope", "user", JSON.stringify(entry)], { encoding: "utf8" });
        if (r.status === 0) return "scope user, lewat perintah claude mcp";
      }
      mergeJsonFile(path.join(HOME, ".claude.json"), "mcpServers", SERVER_KEY, entry);
      return "~/.claude.json (tutup Claude Code dulu kalau sedang terbuka)";
    },
    uninstall() {
      try {
        editClaudeHook(false);
      } catch (e) {
        warn(`Claude Code: hook awal sesi tidak dicopot (${e.message})`);
      }
      const bin = !IS_WIN && which("claude");
      if (bin && spawnSync(bin, ["mcp", "remove", SERVER_KEY, "--scope", "user"], { stdio: "ignore" }).status === 0) return;
      const f = path.join(HOME, ".claude.json");
      if (exists(f)) mergeJsonFile(f, "mcpServers", SERVER_KEY, undefined);
    },
    restart: "buka sesi baru",
  },
  {
    id: "opencode",
    label: "OpenCode",
    file: () => path.join(HOME, ".config", "opencode", "opencode.json"),
    detect: () => Boolean(which("opencode")) || exists(path.join(HOME, ".config", "opencode")),
    install(url, token) {
      const f = this.file();
      mergeJsonFile(f, "mcp", SERVER_KEY, { type: "remote", url, enabled: true, oauth: false, headers: { Authorization: `Bearer ${token}` } });
      return f.replace(HOME, "~");
    },
    uninstall() {
      if (exists(this.file())) mergeJsonFile(this.file(), "mcp", SERVER_KEY, undefined);
    },
    restart: "tutup lalu buka lagi",
  },
  {
    id: "antigravity",
    label: "Antigravity",
    file: () => path.join(HOME, ".gemini", "config", "mcp_config.json"),
    detect: () => exists(path.join(HOME, ".gemini")) || Boolean(which("agy")) || Boolean(which("antigravity")),
    install(url, token) {
      const f = this.file();
      mergeJsonFile(f, "mcpServers", SERVER_KEY, { serverUrl: url, headers: { Authorization: `Bearer ${token}` } });
      return f.replace(HOME, "~");
    },
    uninstall() {
      if (exists(this.file())) mergeJsonFile(this.file(), "mcpServers", SERVER_KEY, undefined);
    },
    restart: "reload MCP server atau restart aplikasi",
  },
];

function pickAgentsFromFlag(v) {
  if (v === "none") return [];
  if (v === "all") return AGENTS;
  if (v === undefined || v === true || v === "auto") return AGENTS.filter((a) => a.detect());
  const ids = list(v);
  return AGENTS.filter((a) => ids.includes(a.id));
}

async function chooseAgents() {
  if (args.agents !== undefined) return pickAgentsFromFlag(args.agents);
  const detected = AGENTS.map((a) => a.detect());
  AGENTS.forEach((a, i) => say(`  ${i + 1}) ${a.label}${detected[i] ? green("  terdeteksi") : ""}`));
  const def = AGENTS.map((_, i) => (detected[i] ? i + 1 : null)).filter(Boolean).join(",");
  const answer = await ask("Pasang ke nomor berapa? Pisah koma, 0 untuk lewati", def || "0");
  if (answer === "0") return [];
  return answer
    .split(/[\s,]+/)
    .map((n) => AGENTS[Number(n) - 1])
    .filter(Boolean);
}

function installAgents(cfg, agents) {
  const done = [];
  for (const a of agents) {
    try {
      const where = a.install(cfg.url, cfg.token);
      ok(`${a.label}: terpasang (${where})`);
      done.push(a);
    } catch (e) {
      fail(`${a.label}: ${e.message}`);
      say(dim(`  Tambahkan server "${SERVER_KEY}" manual dengan URL ${cfg.url} dan token dari ${CONF_FILE}.`));
    }
  }
  if (done.length) say(`Restart agentnya supaya relay terbaca: ${done.map((a) => `${a.label} (${a.restart})`).join(", ")}.`);
  return done;
}

// ---------- koneksi ----------

const codeLine = (p) => `kode pasangan ${bold(p.code)}`;

function printStatus(me) {
  say(`Kamu: ${bold(me.name)}`);
  say(`Terhubung: ${me.connected.length ? me.connected.map((p) => p.name).join(", ") : dim("belum ada")}`);
  if (me.incoming.length) say(`Permintaan masuk: ${me.incoming.map((p) => `${p.name} (${p.code})`).join(", ")}`);
  if (me.outgoing.length) say(`Menunggu diterima: ${me.outgoing.map((p) => `${p.name} (${p.code})`).join(", ")}`);
}

async function connectTo(cfg, names) {
  for (const name of names) {
    try {
      const r = await call(cfg, "/api/connect", { name });
      if (r.status === "connected") ok(`Terhubung dengan ${name} (${codeLine(r)})`);
      else ok(`Permintaan ke ${name} terkirim, ${codeLine(r)}. Menunggu ${name} menerima.`);
    } catch (e) {
      fail(`${name}: ${e.message}`);
    }
  }
}

async function choosePeople(cfg) {
  const { people } = await call(cfg, "/api/people");
  const avail = people.filter((p) => p.status === "none" || p.status === "incoming");
  if (!avail.length) {
    say(dim("Belum ada orang lain yang bisa dihubungi. Setelah temanmu daftar, jalankan perintah ini lagi."));
    return [];
  }
  avail.forEach((p, i) => say(`  ${i + 1}) ${p.name}${p.status === "incoming" ? green("  sudah meminta terhubung denganmu") : ""}`));
  const answer = await ask("Mau terhubung dengan siapa? Nomor atau nama, pisah koma. Enter untuk nanti", "");
  return answer
    .split(/[\s,]+/)
    .filter(Boolean)
    .map((t) => (/^\d+$/.test(t) ? avail[Number(t) - 1]?.name : t.toLowerCase()))
    .filter(Boolean);
}

async function reviewIncoming(cfg, me, only) {
  const incoming = me.incoming.filter((p) => !only || only.includes(p.name));
  if (!incoming.length) {
    say(dim("Tidak ada permintaan masuk."));
    return;
  }
  for (const p of incoming) {
    say(`${bold(p.name)} ingin terhubung, ${codeLine(p)}.`);
    say(dim(`  Cocokkan kode ini dengan ${p.name} lewat chat. Kalau beda, tolak.`));
    const yes = only ? true : await yesNo(`Terima ${p.name}?`, false);
    try {
      if (yes) {
        await call(cfg, "/api/accept", { name: p.name });
        ok(`Terhubung dengan ${p.name}. Agent kalian sekarang bisa saling kirim handoff.`);
      } else if (!only && (await yesNo(`Tolak permintaan ${p.name}?`, false))) {
        await call(cfg, "/api/reject", { name: p.name });
        ok(`Permintaan ${p.name} ditolak.`);
      } else say(dim(`  ${p.name} dilewati.`));
    } catch (e) {
      fail(`${p.name}: ${e.message}`);
    }
  }
}

// ---------- alur utama ----------

async function setup() {
  let cfg = readConfig();
  if (cfg) {
    say(`Sudah terpasang sebagai ${bold(cfg.name)}.`);
    return menu(cfg);
  }
  say(bold("agent-relay") + dim("  kirim konteks antar agent coding (Claude Code, OpenCode, Antigravity)"));
  say();
  const answer = args.invite || (await ask("Tautan atau kode undangan dari temanmu (Enter kalau sudah punya akun)", ""));
  if (!answer && !args.name && !inputClosed) return login();
  const invite = String(answer).replace(/^.*#/, "").trim();
  say(bold("1. Nama kamu"));
  for (;;) {
    const name = String(args.name || (await ask("Nama (huruf kecil, mis. budi)", ""))).toLowerCase();
    if (!name) throw new Error("Nama belum diisi. Kalau dijalankan agent, tambahkan --name <nama>.");
    try {
      const r = await call(null, "/signup", { name, invite });
      cfg = { name: r.name, url: r.url, server: r.url.replace(/\/mcp$/, ""), token: r.token };
      saveConfig(cfg);
      ok(`Terdaftar sebagai ${bold(r.name)}. Token disimpan di ${CONF_FILE.replace(HOME, "~")} dan tidak ditampilkan.`);
      break;
    } catch (e) {
      fail(e.message);
      if (args.name || inputClosed) throw new Error("Pendaftaran gagal.");
    }
  }

  say();
  say(bold("2. Pasang ke agent coding"));
  installAgents(cfg, await chooseAgents());

  say();
  if (args.connect !== undefined) await connectTo(cfg, list(args.connect));
  const me = await call(cfg, "/api/me");
  if (me.connected.length) ok(`Terhubung dengan ${me.connected.map((p) => bold(p.name)).join(", ")}.`);
  say(bold("Selesai.") + ` Coba bilang ke AI-mu: "kirim konteks ini ke ${me.connected[0]?.name || "budi"}" atau "cek inbox relay".`);
  if (!me.connected.length) say(`Undang teman dengan ${bold(`${CMD} invite`)}.`);
}

// ---------- akun ----------

function openBrowser(url) {
  if (process.env.AGENT_RELAY_NO_BROWSER) return;
  const [cmd, a] = IS_WIN ? ["rundll32", ["url.dll,FileProtocolHandler", url]] : process.platform === "darwin" ? ["open", [url]] : ["xdg-open", [url]];
  try {
    const p = spawn(cmd, a, { stdio: "ignore", detached: true });
    p.on("error", () => {}); // tautannya tetap tercetak
    p.unref();
  } catch {
    // sama
  }
}

// Browser mengirim kode ke 127.0.0.1, lalu kode ditukar dengan kunci khusus komputer ini.
async function browserLogin() {
  const base = String(args.url || process.env.AGENT_RELAY_URL || DEFAULT_URL).replace(/\/+$/, "");
  const verifier = randomBytes(32).toString("base64url");
  const state = randomBytes(24).toString("base64url");
  let settle;
  const result = new Promise((resolve, reject) => (settle = { resolve, reject }));
  result.catch(() => {});
  let used = false;
  const server = http.createServer(async (req, res) => {
    const q = new URL(req.url, "http://127.0.0.1").searchParams;
    const reply = (status, text, headers = {}) => res.writeHead(status, { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store", connection: "close", ...headers }).end(text);
    if (q.get("state") !== state || used) return reply(404, "Tidak ditemukan.");
    used = true;
    if (!q.get("code")) {
      reply(200, "Login ditolak. Halaman ini boleh ditutup.");
      return settle.reject(new Error("Login ditolak di browser."));
    }
    try {
      const r = await call(null, "/cli/token", { code: q.get("code"), verifier });
      reply(302, "", { location: `${base}/cli/done` });
      settle.resolve(r);
    } catch (e) {
      reply(400, e.message);
      settle.reject(e);
    }
  });
  await new Promise((resolve, reject) => server.once("error", reject).listen(0, "127.0.0.1", resolve));
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const url = `${base}/cli?${new URLSearchParams({ port: server.address().port, state, challenge, label: os.hostname().slice(0, 40) })}`;
  say("Browser akan terbuka. Tekan Izinkan di sana. Kalau tidak terbuka, buka tautan ini di komputer ini:");
  say(`  ${url}`);
  openBrowser(url);
  const timer = setTimeout(() => settle.reject(new Error("Tidak ada jawaban dari browser dalam 5 menit. Jalankan lagi perintahnya.")), 5 * 60e3);
  try {
    // Cadangan untuk komputer tanpa browser (mis. lewat SSH): kunci akun tetap bisa ditempel.
    const pasted = inputClosed ? new Promise(() => {}) : pasteKey();
    return await Promise.race([result, pasted]);
  } finally {
    waiting = null;
    clearTimeout(timer);
    server.close();
    // Beri waktu halaman terakhir terkirim, lalu putus sambungan yang dibiarkan terbuka browser.
    setTimeout(() => server.closeAllConnections?.(), 1000);
  }
}

async function pasteKey() {
  for (;;) {
    const token = await ask("Menunggu browser (atau tempel kunci akun di sini)", "");
    if (inputClosed && !token) return new Promise(() => {});
    if (!token) continue;
    if (!/^relay_\S{20,}$/.test(token)) fail("Itu bukan kunci akun. Kuncinya diawali relay_.");
    else {
      try {
        const me = await call({ token }, "/api/me");
        return { name: me.name, url: me.url, token };
      } catch (e) {
        fail(e.message);
      }
    }
  }
}

async function login() {
  const old = readConfig();
  const r = await browserLogin();
  const cfg = { name: r.name, url: r.url, server: r.url.replace(/\/mcp$/, ""), token: r.token };
  saveConfig(cfg);
  say();
  ok(`Masuk sebagai ${bold(r.name)}.`);
  // Login ulang tidak meninggalkan kunci lama komputer ini.
  if (old?.token && old.token !== r.token) await call(old, "/api/end-device", {}).catch(() => {});
  installAgents(cfg, await chooseAgents());
}

async function makeInvite(cfg) {
  const r = await call(cfg, "/api/invite", {});
  ok(`Undangan untuk satu orang, berlaku sampai ${r.expires_at}:`);
  say(`  ${r.url}`);
  say(`  atau di terminal: ${CMD} setup --invite ${r.code}`);
  say(dim("  Kirim langsung ke orangnya. Yang memakainya otomatis terhubung denganmu."));
}

// Kirim satu file utuh: agent-relay send budi catatan.md
async function sendFile(cfg, to, file) {
  if (!to || !file) throw new Error(`Pakai: ${CMD} send <nama> <file.md>`);
  const text = fs.readFileSync(file, "utf8").trim();
  if (!text) throw new Error("File kosong.");
  const short = (v, max) => (v.length > max ? v.slice(0, max - 1).trimEnd() + "…" : v);
  const plain = (l) => l.replace(/^[\s#>*+-]+/, "").replace(/[*`]+/g, "").replace(/\s+/g, " ").trim();
  // Sama dengan excerpt() di server: tabel dan judul bagian tidak ikut ke ringkasan.
  const lines = text.split("\n").filter((l) => !/^\s*(\||```|~~~|-{3,}\s*$)/.test(l) && /[\p{L}\p{N}]/u.test(l));
  const title = short(plain(lines[0] || path.basename(file)), 120);
  const summary = short(lines.slice(1).filter((l) => !/^#{1,6}\s/.test(l)).slice(0, 6).map(plain).join(" ") || title, 280);
  const res = await fetch(cfg.url, {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json, text/event-stream", authorization: `Bearer ${cfg.token}` },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "handoff_post", arguments: { to, title, summary, detail: text, files: [{ path: path.basename(file) }] } } }),
  });
  const data = await res.json().catch(() => ({}));
  const reply = data.result?.content?.[0]?.text || data.error?.message || `Server membalas ${res.status}`;
  if (!res.ok || !data.result || data.result.isError) throw new Error(reply);
  ok(`${path.basename(file)} terkirim ke ${bold(to)} (${reply.match(/#\d+/)[0]}).`);
  if (/dikarantina/.test(reply)) warn(`Ditandai mencurigakan, jadi ${to} harus meninjaunya dulu di halaman web.`);
}

async function openWeb(cfg) {
  const r = await call(cfg, "/api/login-code", {});
  say("Buka tautan ini di browser (sekali pakai, 5 menit). Jangan dibagikan:");
  say(`  ${r.url}`);
}

async function rotate(cfg) {
  if (!args.yes && !(await yesNo("Ganti token? Token lama, sesi web, dan izin aplikasi langsung mati.", false))) return;
  const r = await call(cfg, "/api/rotate-token", {});
  const next = { ...cfg, token: r.token };
  saveConfig(next);
  ok("Token diganti.");
  installAgents(next, args.agents !== undefined ? pickAgentsFromFlag(args.agents) : AGENTS.filter((a) => a.detect()));
}

async function menu(cfg) {
  for (;;) {
    const me = await call(cfg, "/api/me");
    say();
    printStatus(me);
    say();
    say(`  1) Terima atau tolak permintaan masuk${me.incoming.length ? green(` (${me.incoming.length})`) : ""}`);
    say("  2) Hubungkan ke orang lain");
    say("  3) Pasang ke agent coding lagi");
    say("  4) Putuskan koneksi atau batalkan permintaan");
    say("  5) Hapus akun dan copot dari semua agent");
    say("  6) Undang teman");
    say("  7) Buka halaman web");
    say("  8) Ganti token (kalau bocor)");
    say("  0) Keluar");
    const pick = await ask("Pilih", "0");
    if (pick === "1") await reviewIncoming(cfg, me);
    else if (pick === "2") {
      const names = await choosePeople(cfg);
      if (names.length) await connectTo(cfg, names);
    } else if (pick === "3") installAgents(cfg, await chooseAgents());
    else if (pick === "4") {
      const all = [...me.connected, ...me.outgoing];
      if (!all.length) say(dim("Belum ada koneksi."));
      else {
        all.forEach((p, i) => say(`  ${i + 1}) ${p.name}`));
        const p = all[Number(await ask("Nomor", "")) - 1];
        if (p && (await yesNo(`Putuskan ${p.name}?`, false))) {
          await call(cfg, "/api/disconnect", { name: p.name });
          ok(`Koneksi dengan ${p.name} diputus.`);
        }
      }
    } else if (pick === "5") {
      if (await yesNo(`Hapus akun ${cfg.name} beserta semua kartunya?`, false)) return deleteAccount(cfg);
    } else if (pick === "6") await makeInvite(cfg);
    else if (pick === "7") await openWeb(cfg);
    else if (pick === "8") {
      await rotate(cfg);
      cfg = readConfig();
    } else return;
    if (inputClosed && !lines.length) return;
  }
}

async function deleteAccount(cfg) {
  await call(cfg, "/api/delete-account", { confirm: cfg.name });
  for (const a of AGENTS) {
    try {
      a.uninstall();
    } catch (e) {
      warn(`${a.label}: ${e.message}`);
    }
  }
  fs.rmSync(CONF_FILE, { force: true });
  ok(`Akun ${cfg.name} dihapus dan relay dicopot dari agent.`);
}

function needConfig() {
  const cfg = readConfig();
  if (!cfg) throw new Error(`Belum terpasang. Jalankan ${CMD} dulu.`);
  return cfg;
}

function help() {
  say(`${bold("agent-relay")}  kirim konteks antar agent coding

  ${CMD}                         wizard pertama kali, lalu menu
  ${CMD} setup --invite KODE --name budi --agents auto
                                    sama, tanpa pertanyaan (bisa dijalankan agent)
  ${CMD} send <nama> <file.md>   kirim satu file ke teman
  ${CMD} invite                  undang satu teman
  ${CMD} web                     tautan masuk ke halaman web
  ${CMD} login                   masuk ke akun yang sudah ada lewat browser
  ${CMD} rotate-token [--yes]    ganti token kalau bocor
  ${CMD} status                  siapa saja koneksimu
  ${CMD} connect <nama>...       minta terhubung
  ${CMD} accept [nama...]        terima permintaan masuk
  ${CMD} reject <nama>           tolak permintaan
  ${CMD} disconnect <nama>       putuskan koneksi
  ${CMD} install [--agents claude,opencode,antigravity]
                                    pasang ulang ke agent (--no-hook: tanpa pemberitahuan awal sesi)
  ${CMD} uninstall [--delete-account]
                                    copot dari agent (dan hapus akun)

Token disimpan di ${CONF_FILE.replace(HOME, "~")} (hanya bisa dibaca kamu) dan tidak pernah dicetak.`);
}

async function main() {
  const cmd = args._[0];
  const rest = args._.slice(1).map((s) => s.toLowerCase());
  if (args.help || cmd === "help") return help();
  if (!cmd || cmd === "setup") return setup();
  if (cmd === "login") return login();
  const cfg = needConfig();
  if (cmd === "invite") return makeInvite(cfg);
  if (cmd === "web") return openWeb(cfg);
  if (cmd === "send") return sendFile(cfg, rest[0], args._[2]);
  if (cmd === "rotate-token") return rotate(cfg);
  if (cmd === "status") return printStatus(await call(cfg, "/api/me"));
  if (cmd === "connect") return connectTo(cfg, rest.length ? rest : await choosePeople(cfg));
  if (cmd === "accept") return reviewIncoming(cfg, await call(cfg, "/api/me"), rest.length ? rest : null);
  if (cmd === "reject" || cmd === "disconnect") {
    for (const name of rest) {
      try {
        await call(cfg, `/api/${cmd}`, { name });
        ok(`${name}: ${cmd === "reject" ? "permintaan ditolak" : "koneksi diputus"}.`);
      } catch (e) {
        fail(`${name}: ${e.message}`);
      }
    }
    return;
  }
  if (cmd === "install") return void installAgents(cfg, args.agents !== undefined ? pickAgentsFromFlag(args.agents) : await chooseAgents());
  if (cmd === "uninstall") {
    if (args["delete-account"]) return deleteAccount(cfg);
    for (const a of AGENTS) {
      try {
        a.uninstall();
      } catch (e) {
        warn(`${a.label}: ${e.message}`);
      }
    }
    return ok("Relay dicopot dari semua agent. Akunmu masih ada; pasang lagi dengan perintah install.");
  }
  help();
  process.exitCode = 1;
}

main()
  .catch((e) => {
    fail(e.message);
    process.exitCode = 1;
  })
  .finally(() => rl?.close());
