// Beri tahu halaman yang terbuka milik akun-akun ini. Gagal di sini tidak boleh menggagalkan kiriman.
export async function signal(env, names) {
  const res = await Promise.allSettled([...new Set(names)].map((n) => env.LIVE.getByName(n).signal()));
  const failed = res.filter((r) => r.status === "rejected");
  if (failed.length) console.warn(JSON.stringify({ event: "live_failed", count: failed.length, error: String(failed[0].reason) }));
}
