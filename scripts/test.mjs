// Jalankan semua uji terhadap server lokal sementara dengan database kosong. Tidak menyentuh server produksi.
//   npm test
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const PORT = Number(process.env.TEST_PORT || 8799);
const base = `http://127.0.0.1:${PORT}`;
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "relay-test-"));
const wrangler = path.join("node_modules", "wrangler", "bin", "wrangler.js");
const env = { ...process.env, WRANGLER_SEND_METRICS: "false", WRANGLER_HIDE_BANNER: "true", CI: "1" };

const mig = spawnSync(process.execPath, [wrangler, "d1", "migrations", "apply", "agent-relay-sin", "--local", "--persist-to", dir], { env, encoding: "utf8" });
if (mig.status) {
  console.error(mig.stdout, mig.stderr);
  process.exit(1);
}

const envFile = path.join(dir, "test.env");
fs.writeFileSync(envFile, `PUBLIC_URL=${base}\nSIGNUP_MODE=invite\nSIGNUP_PER_HOUR=500\nSIGNUP_PER_DAY=500\n`);
const log = fs.openSync(path.join(dir, "dev.log"), "w");
const dev = spawn(process.execPath, [wrangler, "dev", "--ip", "127.0.0.1", "--port", String(PORT), "--persist-to", dir, "--env-file", envFile, "--test-scheduled"], {
  env,
  stdio: ["ignore", log, log],
});

let code = 1;
try {
  for (let i = 0; ; i++) {
    if (i > 60) throw new Error("Server uji tidak menyala");
    if (await fetch(`${base}/health`).then((r) => r.ok, () => false)) break;
    await new Promise((r) => setTimeout(r, 500));
  }
  // Akun pertama di database kosong tidak butuh undangan; akun ini mengundang semua akun uji.
  const host = await fetch(`${base}/signup`, { method: "POST", headers: { "content-type": "application/json" }, body: '{"name":"uji-host"}' }).then((r) => r.json());
  const testEnv = { ...process.env, RELAY_URL: base, RELAY_HOST_TOKEN: host.token, RELAY_STATE: dir };
  code = 0;
  for (const f of ["security-test.mjs", "smoke-test.mjs", "projects-test.mjs", "cli-test.mjs"]) {
    console.log(`\n=== ${f}`);
    const status = spawnSync(process.execPath, ["--import", "./scripts/workers-stub.mjs", path.join("scripts", f)], { stdio: "inherit", env: testEnv }).status ?? 1;
    code ||= status;
  }
} catch (e) {
  console.error(e.message);
  code = 1;
} finally {
  dev.kill("SIGTERM");
  if (code) console.error(fs.readFileSync(path.join(dir, "dev.log"), "utf8").slice(-6000));
  fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
process.exit(code);
