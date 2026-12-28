// Utilitas umum: error, hash, waktu, validasi argumen.

export const SERVER_NAME = "agent-relay";
export const SERVER_VERSION = "1.0.0";
export const SETUP_CMD = "npx -y --allow-git=root github:Alfthrpy/agent-relay";

export const LIMITS = {
  title: 120,
  summary: 400,
  item: 200,
  items: 10,
  detail: 60000, // cukup untuk satu file .md utuh
  contextValue: 16000,
  key: 64,
  project: 64,
  name: 24,
  question: 1000,
  source: 300,
  body: 256 * 1024,
  form: 2 * 1024 * 1024, // beberapa file .md sekaligus
  pendingOut: 20,
  links: 100,
  signupPerHour: 10,
  signupPerDay: 30,
  invitesOpen: 20,
  inviteDays: 7,
  devices: 20, // komputer yang login lewat terminal, per akun
  history: 50,
  groupTitle: 60,
  category: 24,
  categories: 12, // per project; lebih dari ini menyaring jadi sama pusingnya dengan membaca semua
  groupMembers: 40,
  groups: 100,
};

export class ToolError extends Error {}

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const enc = new TextEncoder();

export async function sha256Hex(text) {
  const buf = await crypto.subtle.digest("SHA-256", enc.encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function sha256B64url(text) {
  const buf = await crypto.subtle.digest("SHA-256", enc.encode(text));
  return btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function randomB64url(bytes) {
  const a = crypto.getRandomValues(new Uint8Array(bytes));
  return btoa(String.fromCharCode(...a)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export const SLUG = /^[a-z0-9][a-z0-9._-]*$/;
export const NAME_RE = /^[a-z][a-z0-9_-]{1,23}$/;
export const RESERVED = new Set(["admin", "root", "system", "relay", "agent-relay", "server", "semua", "all", "everyone", "assistant", "user", "claude", "chatgpt", "gemini"]);

export function ago(iso) {
  const s = Math.max(0, (Date.now() - Date.parse(iso)) / 1000);
  if (s < 60) return "baru saja";
  if (s < 3600) return `${Math.floor(s / 60)} menit lalu`;
  if (s < 86400) return `${Math.floor(s / 3600)} jam lalu`;
  return `${Math.floor(s / 86400)} hari lalu`;
}

export const approxTokens = (n) => Math.ceil((n || 0) / 4);
const cut = (d) => d.toISOString().replace(/\.\d{3}Z$/, "Z");
export const nowIso = () => cut(new Date());
export const isoIn = (ms) => cut(new Date(Date.now() + ms));
export const placeholders = (n) => Array(n).fill("?").join(",");

export function parseJson(s, fallback) {
  if (!s) return fallback;
  try {
    return JSON.parse(s) ?? fallback;
  } catch {
    return fallback;
  }
}

export function json(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store", "x-content-type-options": "nosniff", ...headers },
  });
}

// Baca body dengan batas nyata; content-length tidak bisa dipercaya.
export async function readLimited(request, max) {
  if (Number(request.headers.get("content-length") || 0) > max) throw new HttpError(413, "Request terlalu besar.");
  if (!request.body) return "";
  const reader = request.body.getReader();
  const chunks = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) {
      await reader.cancel();
      throw new HttpError(413, "Request terlalu besar.");
    }
    chunks.push(value);
  }
  const all = new Uint8Array(size);
  let at = 0;
  for (const c of chunks) {
    all.set(c, at);
    at += c.byteLength;
  }
  return new TextDecoder().decode(all);
}

export async function limited(binding, key) {
  if (!(await binding.limit({ key })).success) throw new HttpError(429, "Terlalu banyak permintaan. Coba lagi sebentar.");
}

export const clientIp = (request) => request.headers.get("cf-connecting-ip") || "local";
