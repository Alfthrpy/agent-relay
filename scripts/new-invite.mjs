// Buat undangan sekali pakai langsung di D1 (butuh akses wrangler ke akun Cloudflare).
// Biasanya cukup sekali, untuk admin pertama. Setelah itu admin membuat undangan
// lewat tool invite_create dari agent-nya sendiri, tanpa wrangler.
// Pakai: npm run invite -- <nama> [--admin] [--projects a,b] [--project slug] [--hours 24] [--local] [--print-sql]
//        [--url https://agent-relay.<subdomain>.workers.dev]
import { randomBytes, createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { setupPrompt } from "../src/setup-text.js";

const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const SLUG = /^[a-z0-9][a-z0-9._-]*$/;
const name = args.find((a, i) => !a.startsWith("--") && !(i > 0 && args[i - 1].startsWith("--") && !["--admin", "--local", "--print-sql"].includes(args[i - 1])));
const projects = opt("--projects", "*");
const project = opt("--project", null);
const hours = Number(opt("--hours", "24"));
const url = opt("--url", "https://agent-relay.alfthr378.workers.dev").replace(/\/+$/, "");
if (!name || !SLUG.test(name) || !/^(\*|[a-z0-9][a-z0-9._,-]*)$/.test(projects) || (project && !SLUG.test(project)) || !(hours >= 1 && hours <= 168)) {
  console.error("Pakai: npm run invite -- <nama> [--admin] [--projects a,b] [--project slug] [--hours 1-168] [--url ...] [--local] [--print-sql]");
  process.exit(1);
}

const code = `inv_${randomBytes(24).toString("base64url")}`;
const hash = createHash("sha256").update(code).digest("hex");
const expires = new Date(Date.now() + hours * 3600e3).toISOString().replace(/\.\d{3}Z$/, "Z");
const q = (v) => (v == null ? "NULL" : `'${v}'`);
const sql = `INSERT INTO invites (code_hash, name, projects, project, admin, created_by, expires_at) VALUES ('${hash}', '${name}', '${projects}', ${q(project)}, ${args.includes("--admin") ? 1 : 0}, 'cli', '${expires}');`;

if (args.includes("--print-sql")) {
  console.log(sql);
} else {
  const where = args.includes("--local") ? "--local" : "--remote";
  execFileSync("npx", ["wrangler", "d1", "execute", "agent-relay", where, "--command", sql], { stdio: ["ignore", "ignore", "inherit"] });
}
console.error(`\nUndangan untuk ${name}. Tempel teks di bawah ke agent (Claude Code, Antigravity atau OpenCode):\n`);
console.log(setupPrompt(url, code, project, hours));
