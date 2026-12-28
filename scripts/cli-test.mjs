// Uji CLI dengan HOME sementara: undangan, pemasangan hook, rotasi, dan pencopotan tanpa merusak config lain.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const base = process.env.RELAY_URL;
const api = (p, body) =>
  fetch(base + p, { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${process.env.RELAY_HOST_TOKEN}` }, body: JSON.stringify(body || {}) }).then((r) => r.json());
let pass = 0;
let fail = 0;
const ok = (n, c, extra = "") => {
  c ? pass++ : fail++;
  if (!c || process.env.VERBOSE) console.log(`${c ? "PASS" : "FAIL"} ${n}${c ? "" : ` :: ${extra}`}`);
};
const home = fs.mkdtempSync(path.join(os.tmpdir(), "relay-cli-"));
// PATH hanya berisi node, jadi perintah claude asli di komputer ini tidak pernah dipanggil.
const bin = path.join(home, "bin");
fs.mkdirSync(bin);
fs.symlinkSync(process.execPath, path.join(bin, "node"));
const env = { HOME: home, USERPROFILE: home, PATH: bin, AGENT_RELAY_URL: base, NO_COLOR: "1" };
const run = (...a) => {
  const r = spawnSync(process.execPath, ["bin/agent-relay.mjs", ...a], { env, encoding: "utf8", input: "" });
  return { out: r.stdout + r.stderr, code: r.status };
};
const settings = path.join(home, ".claude", "settings.json");
fs.mkdirSync(path.dirname(settings));
const original = { model: "x", hooks: { SessionStart: [{ hooks: [{ type: "command", command: "echo punyaku" }] }], Stop: [{ hooks: [] }] } };
fs.writeFileSync(settings, JSON.stringify(original), { mode: 0o644 });
const conf = () => JSON.parse(fs.readFileSync(path.join(home, ".agent-relay", "config.json"), "utf8"));
const hook = () => spawnSync(process.execPath, [path.join(home, ".agent-relay", "hook.mjs")], { env, encoding: "utf8", input: "{}" }).stdout;

const name = `cli${Math.random().toString(36).slice(2, 8)}`;
let r = run("setup", "--name", name, "--agents", "claude", "--connect", "");
ok("setup tanpa undangan ditolak", r.code === 1 && /undangan/.test(r.out), r.out);
const { code } = await api("/api/invite");
r = run("setup", "--invite", code, "--name", name, "--agents", "claude", "--connect", "");
ok("setup dengan undangan", r.code === 0 && /Terdaftar/.test(r.out), r.out);
const token = conf().token;
ok("token tidak dicetak", !r.out.includes(token));
ok("config hanya bisa dibaca pemilik", (fs.statSync(path.join(home, ".agent-relay", "config.json")).mode & 0o077) === 0);
let s = JSON.parse(fs.readFileSync(settings, "utf8"));
ok("hook ditambah, hook lain tetap", s.hooks.SessionStart.length === 2 && s.hooks.SessionStart[0].hooks[0].command === "echo punyaku" && s.model === "x", JSON.stringify(s));
run("install", "--agents", "claude");
s = JSON.parse(fs.readFileSync(settings, "utf8"));
ok("pasang ulang tidak menggandakan hook", s.hooks.SessionStart.length === 2);

ok("hook diam kalau inbox kosong", hook() === "", hook());
await fetch(`${base}/mcp`, {
  method: "POST",
  headers: { "content-type": "application/json", accept: "application/json, text/event-stream", authorization: `Bearer ${process.env.RELAY_HOST_TOKEN}` },
  body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "handoff_post", arguments: { to: name, title: "JUDUL-RAHASIA", summary: "s" } } }),
});
const h = hook();
ok("hook menyebut nomor dan pengirim, bukan isi", /1 kartu belum dibaca: #\d+ dari uji-host/.test(h) && !/JUDUL-RAHASIA/.test(h), h);

const note = path.join(home, "catatan.md");
fs.writeFileSync(note, "# Judul Catatan\n\nIsi file.\n");
r = run("send", "uji-host", note);
ok("perintah send mengirim file", r.code === 0 && /catatan\.md terkirim ke uji-host/.test(r.out), r.out);
r = run("send", "tidakada", note);
ok("send ke orang asing gagal jelas", r.code === 1 && /belum terhubung/.test(r.out), r.out);
r = run("invite");
ok("perintah invite", /\/join#inv_/.test(r.out), r.out);
r = run("web");
ok("perintah web", /\/login#login_/.test(r.out), r.out);
r = run("rotate-token", "--yes", "--agents", "claude");
ok("rotasi memperbarui config agent", conf().token !== token && fs.readFileSync(path.join(home, ".claude.json"), "utf8").includes(conf().token) && !r.out.includes(conf().token), r.out);
r = run("uninstall", "--delete-account");
s = JSON.parse(fs.readFileSync(settings, "utf8"));
ok("copot mengembalikan settings semula", JSON.stringify(s) === JSON.stringify(original), JSON.stringify(s) + r.out);
fs.rmSync(home, { recursive: true, force: true });
console.log(`${pass} lolos, ${fail} gagal`);
process.exit(fail ? 1 : 0);
