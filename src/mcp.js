// Protokol MCP lewat SDK resmi, stateless: satu instance server per request.
// Mendukung klien 2026-07-28 dan klien lama yang memakai initialize.

import { Server, WebStandardStreamableHTTPServerTransport, createMcpHandler, isLegacyRequest } from "@modelcontextprotocol/server";
import { HttpError, LIMITS, SERVER_NAME, SERVER_VERSION, json, readLimited } from "./lib.js";
import { INSTRUCTIONS, runTool, toolsFor } from "./tools.js";

function createServer({ authInfo }) {
  const { env, auth } = authInfo.extra;
  const server = new Server({ name: SERVER_NAME, version: SERVER_VERSION }, { capabilities: { tools: {} }, instructions: INSTRUCTIONS });
  server.setRequestHandler("tools/list", () => ({ tools: toolsFor(auth) }));
  server.setRequestHandler("tools/call", async ({ params }) => {
    const r = await runTool(env, auth, params.name, params.arguments ?? {});
    if (!r) return { content: [{ type: "text", text: "Tool tidak dikenal." }], isError: true };
    return { content: [{ type: "text", text: r.text }], isError: r.isError };
  });
  return server;
}

const modern = createMcpHandler(createServer, {
  legacy: "reject",
  responseMode: "json",
  onerror: (e) => console.warn(JSON.stringify({ event: "mcp_error", error: String(e?.message || e).slice(0, 300) })),
});

const rpcError = (status, code, message) => json({ jsonrpc: "2.0", id: null, error: { code, message } }, status);

export async function handleMcp(request, env, ctx, auth) {
  // Tidak ada push dari server, jadi stream SSE tidak dibuka.
  if (request.method !== "POST") return new Response("Method Not Allowed", { status: 405, headers: { allow: "POST" } });
  auth.defer = (p) => ctx.waitUntil(p);
  let parsedBody;
  try {
    parsedBody = JSON.parse(await readLimited(request.clone(), LIMITS.body));
  } catch (e) {
    return e instanceof HttpError ? rpcError(e.status, -32600, e.message) : rpcError(400, -32700, "Parse error");
  }
  // Satu pesan per request: batch akan melewati batas laju per pengguna.
  if (Array.isArray(parsedBody)) return rpcError(400, -32600, "Batch tidak didukung.");
  const options = { parsedBody, authInfo: { token: "", clientId: auth.via, scopes: [], extra: { env, auth } } };
  if (!(await isLegacyRequest(request, parsedBody))) return modern.fetch(request, options);

  // Klien 2025 dan sebelumnya: balas JSON biasa, sama seperti versi relay sebelumnya.
  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  await createServer(options).connect(transport);
  return transport.handleRequest(request, options);
}
