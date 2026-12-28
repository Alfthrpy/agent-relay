// agent-relay: relay konteks antar agent AI di Cloudflare Workers + D1.
//
//   /mcp                      tool MCP. Token relay_ (CLI) atau OAuth (AI di web)
//   /authorize, /oauth/*      login OAuth 2.1 untuk Claude, ChatGPT, dan klien MCP lain
//   /signup, /api/*, /cli/token  dipakai CLI
//   /cli                      izin login terminal lewat browser
//   /, /login, /join, /app/*  halaman web untuk manusia, termasuk pengguna AI tanpa MCP

import { OAuthProvider } from "@cloudflare/workers-oauth-provider";
import { HttpError, clientIp, json, limited, nowIso, isoIn } from "./lib.js";
import { authenticateProps, authenticateToken, handleApi, handleSignup, redeemDevice } from "./accounts.js";
import { handleMcp } from "./mcp.js";
import { handleWeb } from "./web.js";
import { openLive } from "./live.js";

export { Live } from "./live.js";

const DAY = 86400;

// Konfigurasi OAuth hanya bergantung pada PUBLIC_URL, jadi aman dipakai ulang antar request.
let cached;
function oauth(env) {
  if (cached?.url === env.PUBLIC_URL) return cached.provider;
  const url = env.PUBLIC_URL;
  const provider = new OAuthProvider({
    apiRoute: "/mcp",
    apiHandler: { fetch: oauthMcp },
    defaultHandler: { fetch: app },
    authorizeEndpoint: "/authorize",
    tokenEndpoint: "/oauth/token",
    clientRegistrationEndpoint: "/oauth/register",
    clientIdMetadataDocumentEnabled: true,
    scopesSupported: ["relay:read", "relay:write", "offline_access"],
    requiredScopes: ["relay:read", "relay:write"], // hanya diiklankan; tool menulis diperiksa di runTool
    resourceMetadata: { resource: `${url}/mcp`, authorization_servers: [url], resource_name: "agent-relay" },
    accessTokenTTL: 3600,
    refreshTokenTTL: 30 * DAY,
    refreshTokenIdleTTL: 30 * DAY,
    clientRegistrationTTL: 30 * DAY,
  });
  cached = { url, provider };
  return provider;
}

async function oauthMcp(request, env, ctx) {
  const scope = ctx.auth?.scope ?? [];
  const auth = scope.includes("relay:read") ? await authenticateProps(env, ctx.props, scope) : null;
  if (!auth) {
    return json({ error: "invalid_token", error_description: "Izin sudah dicabut. Hubungkan ulang." }, 401, {
      "www-authenticate": `Bearer error="invalid_token", resource_metadata="${env.PUBLIC_URL}/.well-known/oauth-protected-resource/mcp"`,
    });
  }
  await limited(env.RL_USER, auth.owner);
  return handleMcp(request, env, ctx, auth);
}

async function app(request, env, ctx) {
  const path = new URL(request.url).pathname;
  if (path === "/health") return new Response("ok");
  if (path === "/signup") {
    await limited(env.RL_AUTH, `signup:${clientIp(request)}`);
    return handleSignup(request, env);
  }
  if (path === "/cli/token") {
    if (request.method !== "POST") return json({ error: "Metode tidak didukung." }, 405);
    await limited(env.RL_AUTH, `cli:${clientIp(request)}`);
    return json(await redeemDevice(request, env), 201);
  }
  if (path.startsWith("/api/")) {
    const auth = await authenticateToken(request, env);
    if (!auth) return json({ error: "Token tidak valid. Jalankan setup lagi." }, 401);
    await limited(env.RL_USER, auth.owner);
    return handleApi(request, env, auth, path);
  }
  return handleWeb(request, env, ctx);
}

async function route(request, env, ctx) {
  const url = new URL(request.url);
  // Tolak hostname lain (mis. preview), karena token dan cookie terikat ke PUBLIC_URL.
  if (url.origin !== new URL(env.PUBLIC_URL).origin && url.pathname !== "/health") return json({ error: "Host tidak dikenal." }, 421);
  if (url.pathname === "/app/live") return openLive(request, env);
  if (url.pathname === "/mcp") {
    const auth = await authenticateToken(request, env);
    if (auth) {
      await limited(env.RL_USER, auth.owner);
      return handleMcp(request, env, ctx, auth);
    }
  }
  if (url.pathname.startsWith("/oauth/") && request.method === "POST") await limited(env.RL_OAUTH, `${url.pathname}:${clientIp(request)}`);
  return oauth(env).fetch(request, env, ctx);
}

export default {
  async fetch(request, env, ctx) {
    try {
      return await route(request, env, ctx);
    } catch (e) {
      if (e instanceof HttpError) return json({ error: e.message }, e.status, e.status === 429 ? { "retry-after": "60" } : {});
      console.error(JSON.stringify({ event: "request_failed", path: new URL(request.url).pathname, error: String(e?.stack || e) }));
      return json({ error: "Terjadi kesalahan di server relay." }, 500);
    }
  },

  // Bersih-bersih harian supaya data sementara dan log tidak menumpuk.
  async scheduled(_controller, env) {
    const now = nowIso();
    await env.DB.batch([
      env.DB.prepare("DELETE FROM web_sessions WHERE expires_at <= ?").bind(now),
      env.DB.prepare("DELETE FROM login_codes WHERE expires_at <= ?").bind(now),
      env.DB.prepare("DELETE FROM device_codes WHERE expires_at <= ?").bind(now),
      env.DB.prepare("DELETE FROM invites WHERE expires_at <= ?").bind(now),
      env.DB.prepare("DELETE FROM audit WHERE ts <= ?").bind(isoIn(-90 * DAY * 1000)),
    ]);
    await oauth(env).purgeExpiredData(env, { batchSize: 50 });
  },
};
