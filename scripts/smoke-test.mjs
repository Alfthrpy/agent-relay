// Uji relay: protokol MCP, daftar nama, koneksi yang harus diterima, visibilitas kartu dan context, hapus akun.
// Pakai: RELAY_URL=http://127.0.0.1:8787 node scripts/smoke-test.mjs
// Membuat tiga akun uji (nama acak) lalu menghapusnya lagi di akhir.
const base = (process.env.RELAY_URL || "http://127.0.0.1:8787").replace(/\/+$/, "").replace(/\/mcp$/, "");
const mcpUrl = `${base}/mcp`;

let pass = 0;
let fail = 0;
const ok = (name, cond, extra = "") => {
  cond ? pass++ : fail++;
  console.log(`${cond ? "PASS" : "FAIL"} ${name}${extra && !cond ? " :: " + extra : ""}`);
};

async function http(path, { token, body, method } = {}) {
  const res = await fetch(base + path, {
    method: method || (body === undefined ? "GET" : "POST"),
    headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
  });
  let json = null;
  const text = await res.text();
  try {
    json = JSON.parse(text);
  } catch {}
  return { status: res.status, json, text };
}

async function rpc(token, payload) {
  const res = await fetch(mcpUrl, {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json, text/event-stream", ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(payload),
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {}
  return { status: res.status, json, text };
}

const tool = async (token, name, args = {}) => {
  const r = await rpc(token, { jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } });
  const res = r.json?.result;
  return { isError: res?.isError, text: res?.content?.[0]?.text ?? r.text };
};

const suffix = Math.random().toString(36).slice(2, 7);
const A = `uji-a${suffix}`;
const B = `uji-b${suffix}`;
const C = `uji-c${suffix}`;
const tok = {};

// --- daftar ---
// Server uji memakai mode undangan. Akun pembuka dipakai untuk mengundang, lalu koneksi otomatisnya diputus.
const HOST = process.env.RELAY_HOST_TOKEN || (await http("/signup", { body: { name: `uji-h${suffix}` } })).json?.token;
for (const n of [A, B, C]) {
  const inv = HOST ? (await http("/api/invite", { token: HOST, body: {} })).json?.code : undefined;
  const r = await http("/signup", { body: { name: n, invite: inv } });
  if (HOST) await http("/api/disconnect", { token: HOST, body: { name: n } });
  ok(`signup ${n}`, r.status === 201 && r.json?.token?.startsWith("relay_"), r.text);
  tok[n] = r.json?.token;
}
ok("nama dipakai -> 409", (await http("/signup", { body: { name: A, invite: (await http("/api/invite", { token: HOST, body: {} })).json?.code } })).status === 409);
ok("nama tidak valid -> 400", (await http("/signup", { body: { name: "Bad Name" } })).status === 400);
ok("nama dicadangkan -> 400", (await http("/signup", { body: { name: "admin" } })).status === 400);
ok("signup GET -> 405", (await http("/signup")).status === 405);

// --- protokol MCP ---
ok("tanpa token -> 401", (await rpc(null, { jsonrpc: "2.0", id: 1, method: "tools/list" })).status === 401);
ok("token salah -> 401", (await rpc("relay_x_salahsalahsalahsalah", { jsonrpc: "2.0", id: 1, method: "tools/list" })).status === 401);
ok("api tanpa token -> 401", (await http("/api/me")).status === 401);
const init = await rpc(tok[A], { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "t", version: "1" } } });
ok("initialize", init.json?.result?.protocolVersion === "2025-06-18" && init.json?.result?.instructions);
ok("notification -> 202", (await rpc(tok[A], { jsonrpc: "2.0", method: "notifications/initialized" })).status === 202);
const tl = await rpc(tok[A], { jsonrpc: "2.0", id: 2, method: "tools/list" });
ok("tools/list 8 tool", tl.json?.result?.tools?.length === 8);
ok("GET /mcp -> 405", (await http("/mcp", { token: tok[A] })).status === 405);

// --- sebelum terhubung: tidak bisa apa-apa ---
let r = await tool(tok[A], "handoff_post", { to: B, title: "t", summary: "s" });
ok("post sebelum koneksi ditolak", r.isError && /Belum ada koneksi/.test(r.text), r.text);
r = await tool(tok[B], "handoff_inbox");
ok("inbox sebelum koneksi: arahkan ke setup", /Belum ada koneksi/.test(r.text), r.text);

// --- minta koneksi ---
r = await http("/api/connect", { token: tok[A], body: { name: B } });
ok("A minta ke B", r.status === 201 && r.json?.status === "outgoing" && /^\d{3} \d{3}$/.test(r.json?.code), r.text);
const codeA = r.json?.code;
ok("connect ke diri sendiri ditolak", (await http("/api/connect", { token: tok[A], body: { name: A } })).status === 400);
ok("connect ke nama tak dikenal -> 404", (await http("/api/connect", { token: tok[A], body: { name: "tidakada" + suffix } })).status === 404);
r = await http("/api/me", { token: tok[B] });
ok("B melihat permintaan dari A dengan kode yang sama", r.json?.incoming?.[0]?.name === A && r.json?.incoming?.[0]?.code === codeA, r.text);
r = await tool(tok[B], "handoff_inbox");
ok("inbox B menyebut permintaan menunggu", /1 permintaan koneksi menunggu/.test(r.text), r.text);
r = await tool(tok[A], "handoff_post", { to: B, title: "t", summary: "s" });
ok("post saat masih pending ditolak", r.isError, r.text);
ok("A tidak bisa menerima permintaannya sendiri", (await http("/api/accept", { token: tok[A], body: { name: B } })).status === 404);
r = await http("/api/people", { token: tok[C] });
ok("C melihat daftar orang", r.json?.people?.some((p) => p.name === A && p.status === "none"), r.text);

// --- terima ---
r = await http("/api/accept", { token: tok[B], body: { name: A } });
ok("B menerima A", r.json?.status === "connected" && r.json?.code === codeA, r.text);

// --- bertukar ---
r = await tool(tok[A], "handoff_post", {
  to: B,
  project: "toko-app",
  title: "Endpoint login siap",
  summary: "POST /auth/login mengembalikan JWT 15 menit.",
  decisions: ["refresh token di cookie httpOnly"],
  files: ["src/auth/login.ts", { path: "docs/auth.md", note: "alur" }],
  refs: { branch: "feat/login" },
  detail: "x".repeat(800),
});
ok("A kirim kartu ke B", /^ok #\d+ untuk/.test(r.text), r.text);
const cardId = Number(r.text.match(/#(\d+)/)?.[1]);
r = await tool(tok[A], "handoff_post", { to: C, title: "t", summary: "s" });
ok("A tidak bisa kirim ke C (belum terhubung)", r.isError && /belum terhubung/.test(r.text), r.text);
r = await tool(tok[B], "handoff_inbox");
ok("inbox B berisi kartu A", r.text.includes(`#${cardId}`) && r.text.includes(`Koneksi: ${A}`) && r.text.includes("+detail"), r.text);
r = await tool(tok[B], "handoff_inbox", { project: "lain" });
ok("filter project bekerja", /Inbox kosong/.test(r.text), r.text);
r = await tool(tok[B], "handoff_get", { id: cardId });
ok("B buka kartu tanpa detail", r.text.includes("Keputusan") && r.text.includes("docs/auth.md (alur)") && !r.text.includes("xxxx"), r.text);
r = await tool(tok[B], "handoff_inbox");
ok("kartu ditandai dibaca", /Inbox kosong/.test(r.text), r.text);
r = await tool(tok[C], "handoff_get", { id: cardId });
ok("C tidak bisa membuka kartu", r.isError, r.text);

r = await tool(tok[B], "ask", { to: A, question: "Format error-nya apa?", project: "toko-app" });
ok("B bertanya ke A", /pertanyaan #\d+/.test(r.text), r.text);
const qId = Number(r.text.match(/#(\d+)/)?.[1]);
r = await tool(tok[A], "handoff_post", { reply_to: qId, title: "Jawab: format error", summary: "{error:{code,message}}" });
ok("A menjawab dengan reply_to (ke semua koneksi)", /^ok #/.test(r.text), r.text);
r = await tool(tok[B], "handoff_inbox");
ok("B lihat jawaban", r.text.includes(`jawab #${qId}`), r.text);
r = await tool(tok[C], "handoff_post", { reply_to: cardId, title: "x", summary: "y" });
ok("C tidak bisa reply ke kartu yang tak terlihat", r.isError, r.text);

// --- penolak rahasia ---
r = await tool(tok[A], "handoff_post", { title: "kunci", summary: "pakai ghp_" + "a".repeat(36) });
ok("rahasia ditolak", r.isError && /rahasia/.test(r.text), r.text);

// --- context ---
r = await tool(tok[A], "context_put", { project: "toko-app", key: "api-contract", value: "GET /produk -> [{id,nama}]", expected_version: 0 });
ok("A simpan context", r.text.startsWith("ok api-contract v1"), r.text);
r = await tool(tok[A], "context_put", { project: "toko-app", key: "api-contract", value: "v2", expected_version: 0 });
ok("konflik versi terdeteksi", r.isError && /Konflik/.test(r.text), r.text);
r = await tool(tok[B], "context_get", { project: "toko-app" });
ok("B lihat daftar context A", r.text.includes(`api-contract v1 (${A}`), r.text);
r = await tool(tok[B], "context_get", { project: "toko-app", key: "api-contract" });
ok("B baca isi context A", r.text.includes("GET /produk"), r.text);
r = await tool(tok[C], "context_get", { project: "toko-app", key: "api-contract" });
ok("C tidak bisa baca context A", /belum ada/.test(r.text), r.text);
r = await tool(tok[C], "context_put", { project: "toko-app", key: "api-contract", value: "punya C" });
ok("context C terpisah dari A", r.text.startsWith("ok api-contract v1"), r.text);
r = await tool(tok[B], "context_get", { project: "toko-app", key: "api-contract" });
ok("B tidak melihat context C", !r.text.includes("punya C"), r.text);

// --- search ---
r = await tool(tok[B], "search", { query: "login JWT" });
ok("B cari kartu A", r.text.includes(`#${cardId}`), r.text);
r = await tool(tok[C], "search", { query: "login JWT produk" });
ok("C tidak menemukan apa pun milik A", !r.text.includes(`#${cardId}`) && !r.text.includes(`(${A})`), r.text);

// --- putus ---
ok("B putuskan A", (await http("/api/disconnect", { token: tok[B], body: { name: A } })).json?.status === "removed");
r = await tool(tok[B], "handoff_get", { id: cardId });
ok("setelah putus kartu A tak terlihat", r.isError, r.text);

// --- connect balik = terima ---
await http("/api/connect", { token: tok[C], body: { name: A } });
r = await http("/api/connect", { token: tok[A], body: { name: C } });
ok("connect ke orang yang sudah meminta langsung terhubung", r.json?.status === "connected", r.text);
r = await http("/api/reject", { token: tok[A], body: { name: C } });
ok("reject hanya untuk permintaan pending", r.status === 404, r.text);

// --- bersih ---
for (const n of [A, B, C]) {
  ok(`hapus akun ${n} butuh konfirmasi`, (await http("/api/delete-account", { token: tok[n], body: {} })).status === 400);
  ok(`hapus akun ${n}`, (await http("/api/delete-account", { token: tok[n], body: { confirm: n } })).json?.status === "deleted");
}
ok("token lama tidak berlaku", (await http("/api/me", { token: tok[A] })).status === 401);

console.log(`\n${pass} lolos, ${fail} gagal`);
process.exit(fail ? 1 : 0);
