import { waitUntil } from "cloudflare:workers";

// Objek baru dibuat dekat pemakainya. Yang sudah ada tetap di tempatnya.
export const live = (env, name) => env.LIVE.getByName(name, { locationHint: "apac-se" });

// Beri tahu halaman yang terbuka milik akun-akun ini. Gagal di sini tidak boleh menggagalkan kiriman.
// Berjalan setelah jawaban dikirim, jadi pengirim tidak ikut menunggu.
export function signal(env, names) {
  waitUntil(send(env, names));
}

async function send(env, names) {
  const res = await Promise.allSettled([...new Set(names)].map((n) => live(env, n).signal()));
  const failed = res.filter((r) => r.status === "rejected");
  if (failed.length) console.warn(JSON.stringify({ event: "live_failed", count: failed.length, error: String(failed[0].reason) }));
}
