// Buat token baru untuk satu orang dan simpan hash-nya di D1.
// Pakai: npm run token -- <owner> [--projects a,b] [--local] [--print-sql]
// Token asli hanya dicetak sekali di terminal ini; simpan di env var atau config global, jangan di repo.
import { randomBytes, createHash } from "node:crypto";
import { execFileSync } from "node:child_process";

const args = process.argv.slice(2);
const owner = args.find((a) => !a.startsWith("--"));
if (!owner || !/^[a-z0-9][a-z0-9._-]*$/.test(owner)) {
  console.error("Pakai: npm run token -- <owner> [--projects a,b] [--local] [--print-sql]  (owner: huruf kecil/angka)");
  process.exit(1);
}
const pIdx = args.indexOf("--projects");
const projects = pIdx >= 0 ? args[pIdx + 1] : "*";
if (!/^(\*|[a-z0-9][a-z0-9._,-]*)$/.test(projects)) {
  console.error("--projects harus '*' atau daftar slug dipisah koma");
  process.exit(1);
}
const short = owner.replace(/[^a-z0-9]/g, "").slice(0, 8) || "user";
const token = `relay_${short}_${randomBytes(32).toString("base64url")}`;
const hash = createHash("sha256").update(token).digest("hex");
const sql = `INSERT INTO tokens (token_hash, owner, projects) VALUES ('${hash}', '${owner}', '${projects}');`;

if (args.includes("--print-sql")) {
  console.log(sql);
} else {
  const where = args.includes("--local") ? "--local" : "--remote";
  execFileSync("npx", ["wrangler", "d1", "execute", "agent-relay", where, "--command", sql], { stdio: ["ignore", "ignore", "inherit"] });
}
console.error(`\nToken untuk ${owner} (projects: ${projects}). Ditampilkan sekali ini saja:`);
console.log(token);
console.error("\nCabut token: npx wrangler d1 execute agent-relay --remote --command \"UPDATE tokens SET revoked_at=datetime('now') WHERE owner='" + owner + "'\"");
