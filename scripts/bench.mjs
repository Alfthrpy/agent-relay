// Ringkas log simulasi (RELAY_LOG jsonl) dan bandingkan dengan handoff .md.
// Pakai: node scripts/bench.mjs <folder-log> [folder-md]
// Token dihitung kasar: karakter / 4. Ini perkiraan, bukan hitungan tokenizer.
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";

const [logDir, mdDir] = process.argv.slice(2);
if (!logDir) {
  console.error("Pakai: node scripts/bench.mjs <folder-log> [folder-md]");
  process.exit(2);
}

// Amplop JSON-RPC di sekitar teks hasil tool, kira-kira sebesar ini.
const ENVELOPE = 85;
const tok = (chars) => Math.ceil(chars / 4);

const rows = [];
for (const f of readdirSync(logDir).filter((f) => f.endsWith(".jsonl"))) {
  for (const line of readFileSync(join(logDir, f), "utf8").split("\n")) {
    if (line.trim()) rows.push(JSON.parse(line));
  }
}

const agents = [...new Set(rows.map((r) => r.agent))];
console.log("Per agent (tools/list dipisah karena klien MCP memuatnya sekali per sesi):\n");
for (const a of agents) {
  const mine = rows.filter((r) => r.agent === a);
  const list = mine.filter((r) => r.method === "tools/list");
  const calls = mine.filter((r) => r.method === "tools/call");
  const sentChars = calls.reduce((s, r) => s + r.req_bytes, 0);
  const readChars = calls.reduce((s, r) => s + Math.max(0, r.resp_bytes - ENVELOPE), 0);
  const ms = calls.map((r) => r.ms).sort((x, y) => x - y);
  const p50 = ms[Math.floor(ms.length / 2)] ?? 0;
  const byTool = {};
  for (const r of calls) byTool[r.tool] = (byTool[r.tool] || 0) + 1;
  console.log(`${a}: ${calls.length} panggilan tool`);
  console.log(`  dikirim ~${tok(sentChars)} tok, diterima ~${tok(readChars)} tok`);
  if (list.length) console.log(`  daftar tool ~${tok(list[0].resp_bytes)} tok (sekali per sesi)`);
  console.log(`  latensi median ${p50} ms, maks ${ms[ms.length - 1] ?? 0} ms`);
  console.log(`  ${Object.entries(byTool).map(([t, n]) => `${t} x${n}`).join(", ")}\n`);
}

if (mdDir && existsSync(mdDir)) {
  console.log("Pembanding: file .md handoff yang dibaca utuh oleh penerima:\n");
  for (const f of readdirSync(mdDir).filter((f) => f.endsWith(".md"))) {
    const n = readFileSync(join(mdDir, f), "utf8").length;
    console.log(`  ${f}: ${n} karakter, ~${tok(n)} tok`);
  }
}
