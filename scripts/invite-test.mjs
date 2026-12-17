// Uji alur undangan: POST /join, tool admin, isolasi token, pencabutan.
// Pakai: RELAY_URL=http://127.0.0.1:8787 ADMIN_INVITE=inv_... node scripts/invite-test.mjs
// ADMIN_INVITE dibuat dengan: npm run invite -- uji-admin --admin --local   (kodenya ada di prompt yang tercetak)
const base = (process.env.RELAY_URL || "").replace(/\/mcp$/, "").replace(/\/+$/, "");
const code = process.env.ADMIN_INVITE;
if (!base || !code) { console.error("Set RELAY_URL dan ADMIN_INVITE"); process.exit(2); }

let pass = 0, fail = 0;
const check = (name, ok, info = "") => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : " " + info}`); };
const join = (c) => fetch(`${base}/join`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code: c }) });
let rid = 1;
async function rpc(token, method, params) {
  const r = await fetch(`${base}/mcp`, { method: "POST", headers: { authorization: `Bearer ${token}`, "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: rid++, method, params }) });
  return { status: r.status, body: r.status === 200 ? await r.json() : null };
}
const call = async (t, name, args) => (await rpc(t, "tools/call", { name, arguments: args })).body;
const text = (b) => b?.result?.content?.[0]?.text || b?.error?.message || "";
const codeIn = (s) => (s.match(/inv_[A-Za-z0-9_-]{20,}/) || [])[0];

check("join format salah ditolak 400", (await join("bukan-kode")).status === 400);
check("join kode tak dikenal ditolak 403", (await join("inv_" + "x".repeat(32))).status === 403);
check("join tanpa POST ditolak 405", (await fetch(`${base}/join`)).status === 405);

const r1 = await join(code);
const j1 = r1.status === 200 ? await r1.json() : {};
check("admin menukar undangan", r1.status === 200 && j1.token?.startsWith("relay_") && j1.admin === true, String(r1.status));
check("balasan join berisi perintah Claude Code dan Antigravity", j1.claude_code?.includes("claude mcp add-json") && j1.antigravity_cli?.startsWith("agy mcp add") && j1.antigravity_config?.["agent-relay"]?.serverUrl);
check("undangan yang sama tidak bisa dipakai lagi", (await join(code)).status === 403);
const ADMIN = j1.token;

const listA = await rpc(ADMIN, "tools/list", {});
check("admin melihat 10 tool", listA.body?.result?.tools?.length === 10, String(listA.body?.result?.tools?.length));

const inv1 = await call(ADMIN, "invite_create", { name: "uji-budi", projects: "uji-toko", project: "uji-toko" });
const c1 = codeIn(text(inv1));
check("invite_create memberi prompt dengan kode", !inv1.result.isError && c1 && text(inv1).includes("handoff_inbox"), text(inv1).slice(0, 100));

const r2 = await join(c1);
const j2 = await r2.json();
check("penerima menukar undangan", r2.status === 200 && j2.admin === false && j2.projects === "uji-toko" && j2.rules.includes("uji-toko"));
const BUDI = j2.token;

const listB = await rpc(BUDI, "tools/list", {});
check("non-admin hanya melihat 7 tool", listB.body?.result?.tools?.length === 7);
const tryInv = await call(BUDI, "invite_create", { name: "orang-lain" });
check("non-admin tidak bisa membuat undangan", tryInv?.error?.code === -32602);
check("token baru bisa kirim kartu di project-nya", !(await call(BUDI, "handoff_post", { project: "uji-toko", title: "halo", summary: "tes" })).result.isError);
check("token baru ditolak di project lain", (await call(BUDI, "handoff_inbox", { project: "uji-lain" })).result.isError);
check("kartu berisi kode undangan ditolak", (await call(ADMIN, "handoff_post", { project: "uji-toko", title: "x", summary: `pakai ${c1}` })).result.isError);

const inv2 = await call(ADMIN, "invite_create", { name: "uji-budi", projects: "uji-toko" });
check("undang ulang memberi peringatan token lama", text(inv2).includes("sudah punya token aktif"));
const j3 = await (await join(codeIn(text(inv2)))).json();
check("token lama dicabut saat undangan baru dipakai", (await rpc(BUDI, "tools/list", {})).status === 401 && (await rpc(j3.token, "tools/list", {})).status === 200);

const list = text(await call(ADMIN, "token_list", {}));
check("token_list menampilkan pemilik", list.includes("uji-budi"));
const inv3 = codeIn(text(await call(ADMIN, "invite_create", { name: "uji-budi" })));
check("token_revoke mencabut token dan undangan", text(await call(ADMIN, "token_revoke", { name: "uji-budi" })).startsWith("ok"));
check("token yang dicabut ditolak", (await rpc(j3.token, "tools/list", {})).status === 401);
check("undangan yang dicabut tidak bisa dipakai", (await join(inv3)).status === 403);
check("admin tidak bisa mencabut dirinya sendiri", (await call(ADMIN, "token_revoke", { name: j1.name })).result.isError);

console.log(`\n${pass} lulus, ${fail} gagal`);
process.exitCode = fail ? 1 : 0;
