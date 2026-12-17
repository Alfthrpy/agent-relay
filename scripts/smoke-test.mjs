// Uji dasar relay: protokol, auth, batas ukuran, penolak rahasia, akses project, alur handoff.
// Pakai: RELAY_URL=... TOKEN_A=... TOKEN_B=... TOKEN_C_LIMITED=... node scripts/smoke-test.mjs
// TOKEN_C_LIMITED adalah token yang hanya punya akses ke project lain (mis. --projects proyek-lain).
const url = process.env.RELAY_URL;
const A = process.env.TOKEN_A, B = process.env.TOKEN_B, C = process.env.TOKEN_C_LIMITED;
const P = process.env.TEST_PROJECT || "smoke-test";
if (!url || !A || !B) { console.error("Set RELAY_URL, TOKEN_A, TOKEN_B (dan opsional TOKEN_C_LIMITED)"); process.exit(2); }

let pass = 0, fail = 0;
const ok = (name, cond, extra = "") => { cond ? pass++ : fail++; console.log(`${cond ? "PASS" : "FAIL"} ${name}${extra ? " :: " + extra : ""}`); };

async function post(token, payload, headers = {}) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json, text/event-stream", ...(token ? { authorization: `Bearer ${token}` } : {}), ...headers },
    body: typeof payload === "string" ? payload : JSON.stringify(payload),
  });
  const text = await res.text();
  let json = null; try { json = JSON.parse(text); } catch {}
  return { status: res.status, json, text };
}
const call = async (token, name, args) => {
  const r = await post(token, { jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } });
  const res = r.json?.result;
  return { status: r.status, isError: res?.isError, text: res?.content?.[0]?.text ?? r.text };
};

// Auth
ok("tanpa token -> 401", (await post(null, { jsonrpc: "2.0", id: 1, method: "tools/list" })).status === 401);
ok("token salah -> 401", (await post("relay_x_salah", { jsonrpc: "2.0", id: 1, method: "tools/list" })).status === 401);
const g = await fetch(url, { headers: { authorization: `Bearer ${A}` } });
ok("GET /mcp -> 405", g.status === 405);
const root = await fetch(url.replace(/\/mcp$/, "/"));
ok("path lain -> 404", root.status === 404);

// Protokol
const init = await post(A, { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "smoke", version: "1" } } });
ok("initialize", init.json?.result?.protocolVersion === "2025-06-18" && init.json?.result?.capabilities?.tools, init.text.slice(0, 80));
ok("notifications/initialized -> 202", (await post(A, { jsonrpc: "2.0", method: "notifications/initialized" })).status === 202);
const list = await post(A, { jsonrpc: "2.0", id: 2, method: "tools/list" });
ok("tools/list = 7 tool", list.json?.result?.tools?.length === 7);
ok("method tak dikenal -> -32601", (await post(A, { jsonrpc: "2.0", id: 3, method: "foo/bar" })).json?.error?.code === -32601);
ok("JSON rusak -> 400", (await post(A, "{rusak")).status === 400);
const batch = await post(A, [{ jsonrpc: "2.0", id: 1, method: "ping" }, { jsonrpc: "2.0", id: 2, method: "ping" }]);
ok("batch", Array.isArray(batch.json) && batch.json.length === 2);

// Validasi
ok("summary terlalu panjang ditolak", (await call(A, "handoff_post", { project: P, title: "x", summary: "a".repeat(500) })).isError);
ok("rahasia ditolak", (await call(A, "handoff_post", { project: P, title: "kunci", summary: "pakai api_key=abcdEFGH12345678xyz" })).isError);
ok("private key ditolak", (await call(A, "context_put", { project: P, key: "k", value: "-----BEGIN RSA PRIVATE KEY-----\nabc" })).isError);
ok("slug project tidak valid ditolak", (await call(A, "handoff_inbox", { project: "../etc" })).isError);

// Alur handoff
const post1 = await call(A, "handoff_post", { project: P, title: "Uji handoff", summary: "Kartu uji dari A.", decisions: ["pakai JWT"], detail: "Detail panjang ".repeat(50), files: [{ path: "src/a.js", note: "baru" }], refs: { branch: "main", commit: "abc123" } });
ok("A kirim kartu", !post1.isError && /^ok #\d+/.test(post1.text), post1.text);
const id = Number(post1.text.match(/#(\d+)/)?.[1]);
const inboxA = await call(A, "handoff_inbox", { project: P });
ok("kartu sendiri tidak muncul di inbox A", !inboxA.text.includes(`#${id} `));
const inboxB = await call(B, "handoff_inbox", { project: P });
ok("B lihat kartu di inbox", inboxB.text.includes(`#${id}`), inboxB.text.split("\n")[0]);
const get = await call(B, "handoff_get", { id });
ok("get default tanpa detail", get.text.includes("Keputusan") && !get.text.includes("Detail panjang") && get.text.includes("detail tersedia"));
const getD = await call(B, "handoff_get", { id, sections: ["detail"] });
ok("get detail saat diminta", getD.text.includes("Detail panjang"));
ok("setelah dibaca, inbox B tidak menampilkannya", !(await call(B, "handoff_inbox", { project: P })).text.includes(`#${id} `));
const q = await call(B, "ask", { project: P, question: "JWT expiry berapa menit?" });
ok("B bertanya", !q.isError, q.text);
const qid = Number(q.text.match(/#(\d+)/)?.[1]);
const ans = await call(A, "handoff_post", { project: P, title: "Jawab: 15 menit", summary: "Access token 15 menit, refresh 7 hari.", reply_to: qid });
ok("A menjawab dengan reply_to", !ans.isError);
ok("reply_to ke id tak ada ditolak", (await call(A, "handoff_post", { project: P, title: "x", summary: "x", reply_to: 999999 })).isError);

// Context ber-versi
const c1 = await call(A, "context_put", { project: P, key: "api-contract", value: "POST /login -> {access, refresh}", expected_version: 0 });
ok("context_put v1", c1.text.includes("v1") || c1.text.includes("v"), c1.text);
const v = Number(c1.text.match(/v(\d+)/)?.[1]);
ok("context_put konflik versi ditolak", (await call(B, "context_put", { project: P, key: "api-contract", value: "lain", expected_version: Math.max(0, v - 1) })).isError);
ok("context_get daftar", (await call(B, "context_get", { project: P })).text.includes("api-contract"));
ok("search", (await call(B, "search", { project: P, query: "JWT" })).text.includes("#"));

// Akses project
if (C) {
  ok("token terbatas ditolak di project lain", (await call(C, "handoff_inbox", { project: P })).isError);
  ok("token terbatas tidak bisa get kartu project lain", (await call(C, "handoff_get", { id })).isError);
}

console.log(`\n${pass} lulus, ${fail} gagal`);
process.exit(fail ? 1 : 0);
