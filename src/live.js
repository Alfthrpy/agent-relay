// Pembaruan langsung ke browser. Satu Live per akun memegang WebSocket halaman yang sedang terbuka.
// Yang dikirim hanya sinyal "ada perubahan", tanpa isi atau nama. Isinya tetap diambil browser lewat sesi login,
// jadi sambungan lama tidak pernah bisa membocorkan apa pun.

import { DurableObject } from "cloudflare:workers";
import { HttpError, limited } from "./lib.js";
import { authenticateSession } from "./accounts.js";
import { live } from "./signal.js";

const MAX_TABS = 12;

export class Live extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    // Dijawab tanpa membangunkan objek, jadi tab yang diam tidak memakan biaya.
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
  }

  fetch() {
    const open = this.ctx.getWebSockets();
    for (const ws of open.slice(0, Math.max(0, open.length - MAX_TABS + 1))) close(ws, 1013);
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server);
    return new Response(null, { status: 101, webSocket: client });
  }

  signal() {
    for (const ws of this.ctx.getWebSockets()) {
      try {
        ws.send("new");
      } catch {
        close(ws, 1011);
      }
    }
  }

  // Browser tidak punya alasan mengirim apa pun selain ping.
  webSocketMessage(ws) {
    close(ws, 1008);
  }
}

function close(ws, code) {
  try {
    ws.close(code);
  } catch {}
}

export async function openLive(request, env) {
  if (request.headers.get("upgrade")?.toLowerCase() !== "websocket") throw new HttpError(426, "Butuh WebSocket.");
  // WebSocket tidak tunduk pada CORS, jadi asal halaman wajib diperiksa di sini.
  if (request.headers.get("origin") !== new URL(env.PUBLIC_URL).origin) throw new HttpError(403, "Asal halaman tidak cocok.");
  const auth = await authenticateSession(request, env);
  if (!auth) throw new HttpError(401, "Sesi habis.");
  await limited(env.RL_OAUTH, `live:${auth.owner}`);
  return live(env, auth.owner).fetch(request);
}
