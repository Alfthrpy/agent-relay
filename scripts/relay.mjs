// Klien MCP kecil untuk uji dan simulasi (tanpa dependency).
// Pakai: RELAY_URL=... RELAY_TOKEN=... node scripts/relay.mjs <tool> '<json-args>'
//        node scripts/relay.mjs --list   (lihat daftar tool)
// RELAY_LOG=/path/log.jsonl mencatat ukuran request/response dan latensi tiap panggilan.
import { appendFileSync } from "node:fs";

const url = process.env.RELAY_URL;
const token = process.env.RELAY_TOKEN;
if (!url || !token) {
  console.error("Set RELAY_URL dan RELAY_TOKEN dulu.");
  process.exit(2);
}

async function rpc(method, params, id = 1) {
  const body = JSON.stringify({ jsonrpc: "2.0", id, method, params });
  const t0 = performance.now();
  const res = await fetch(url, {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
      "mcp-protocol-version": "2025-06-18",
    },
    body,
  });
  const text = await res.text();
  const ms = Math.round(performance.now() - t0);
  if (process.env.RELAY_LOG) {
    appendFileSync(
      process.env.RELAY_LOG,
      JSON.stringify({ at: new Date().toISOString(), agent: process.env.RELAY_AGENT || null, method, tool: params?.name || null, req_bytes: body.length, resp_bytes: text.length, ms, status: res.status }) + "\n"
    );
  }
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${text.slice(0, 200)}`);
  const msg = JSON.parse(text);
  if (msg.error) throw new Error(`RPC ${msg.error.code}: ${msg.error.message}`);
  return msg.result;
}

const [tool, argJson] = process.argv.slice(2);
if (!tool) {
  console.error("Pakai: node scripts/relay.mjs <tool> '<json-args>' | --list");
  process.exit(2);
}
if (tool === "--list") {
  const r = await rpc("tools/list", {});
  for (const t of r.tools) {
    const props = t.inputSchema?.properties || {};
    const req = new Set(t.inputSchema?.required || []);
    const args = Object.keys(props).map((k) => (req.has(k) ? k : k + "?")).join(", ");
    console.log(`${t.name}(${args}): ${t.description}`);
  }
} else {
  const args = argJson ? JSON.parse(argJson) : {};
  const r = await rpc("tools/call", { name: tool, arguments: args });
  const text = r.content.map((c) => c.text).join("\n");
  console.log(r.isError ? `ERROR: ${text}` : text);
  if (r.isError) process.exitCode = 1;
}
