// Uji CLI dengan HOME sementara: undangan, pemasangan hook, rotasi, dan pencopotan tanpa merusak config lain.
import { spawn, spawnSync } from "node:child_process";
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
// Login lewat browser: "browser" di sini adalah fetch dengan sesi web akun yang sama.
const cfgFile = path.join(home, ".agent-relay", "config.json");
const mainKey = conf().token;
const form = (p, body, cookie) => fetch(base + p, { method: "POST", redirect: "manual", headers: { origin: base, "cf-connecting-ip": "10.9.9.9", ...(cookie ? { cookie } : {}) }, body: new URLSearchParams(body) });
const cookie = (await form("/login", { secret: mainKey })).headers.get("set-cookie").split(";")[0];
const loginCli = async (act, input, a = ["login", "--agents", "claude"]) => {
  const p = spawn(process.execPath, ["bin/agent-relay.mjs", ...a], { env: { ...env, AGENT_RELAY_NO_BROWSER: "1" } });
  let out = "";
  const link = new Promise((r) => {
    const on = (d) => ((out += d), /\/cli\?\S+\n/.test(out) && r(new URL(out.match(/http\S+\/cli\?\S+/)[0])));
    p.stdout.on("data", on);
    p.stderr.on("data", on);
  });
  if (input === undefined) p.stdin.end();
  else if (input) p.stdin.write(input);
  const done = new Promise((r) => p.on("close", (code) => r({ code, get out() { return out; } })));
  await act(await link, p);
  const t = setTimeout(() => p.kill(), 15000);
  const res = await done;
  clearTimeout(t);
  return res;
};
const press = (decision) => async (u) => {
  const q = Object.fromEntries(u.searchParams);
  const bad = await fetch(`http://127.0.0.1:${q.port}/?state=salah&code=x`);
  ok("state yang salah diabaikan", bad.status === 404);
  const ans = await form("/cli", { ...q, decision }, cookie);
  const to = ans.headers.get("location");
  if (!to) throw new Error(`/cli membalas ${ans.status}: ${(await ans.text()).replace(/<[^>]+>/g, " ").slice(-300)}`);
  const end = await fetch(to, { redirect: "manual" });
  if (decision === "approve") ok("browser kembali ke halaman Relay", end.status === 302 && end.headers.get("location") === `${base}/cli/done`, end.status);
};
r = await loginCli(press("deny"));
ok("login ditolak: gagal jelas, config tetap", r.code === 1 && /ditolak/.test(r.out) && conf().token === mainKey, r.out);
r = await loginCli(press("approve"));
const dev1 = conf().token;
ok("login lewat browser", r.code === 0 && r.out.includes(`Masuk sebagai ${name}`) && dev1 !== mainKey && !r.out.includes(dev1) && fs.readFileSync(path.join(home, ".claude.json"), "utf8").includes(dev1), r.out);
const alive = (t) => fetch(`${base}/api/me`, { headers: { authorization: `Bearer ${t}` } }).then((q) => q.ok);
ok("login terminal tidak mematikan kunci akun", await alive(mainKey));
r = await loginCli(press("approve"));
ok("login ulang mengganti kunci lama komputer ini", conf().token !== dev1 && !(await alive(dev1)) && (await alive(conf().token)));
r = await loginCli(async () => {}, `salah\n${mainKey}\n`);
ok("tanpa browser: kunci akun masih bisa ditempel", r.code === 0 && /bukan kunci akun/.test(r.out) && conf().token === mainKey, r.out);
fs.rmSync(cfgFile);
r = await loginCli(press("approve"), "\n", ["setup", "--agents", "claude"]);
ok("wizard tanpa undangan diarahkan ke login", r.code === 0 && conf().name === name, r.out);

r = run("rotate-token", "--yes", "--agents", "claude");
ok("rotasi memperbarui config agent", conf().token !== token && fs.readFileSync(path.join(home, ".claude.json"), "utf8").includes(conf().token) && !r.out.includes(conf().token), r.out);
r = run("uninstall", "--delete-account");
s = JSON.parse(fs.readFileSync(settings, "utf8"));
ok("copot mengembalikan settings semula", JSON.stringify(s) === JSON.stringify(original), JSON.stringify(s) + r.out);
fs.rmSync(home, { recursive: true, force: true });
console.log(`${pass} lolos, ${fail} gagal`);
process.exit(fail ? 1 : 0);
