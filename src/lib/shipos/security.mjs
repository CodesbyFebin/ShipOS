import { createHash, timingSafeEqual } from "node:crypto";

export const LOCAL_TENANT = "main";
export const MAX_BODY_BYTES = 1024 * 1024;
export const sha256 = value => createHash("sha256").update(value).digest("hex");
const validTenant = value => typeof value === "string" && /^[a-z0-9][a-z0-9_-]{1,63}$/.test(value) && value !== LOCAL_TENANT;
const roles = new Set(["OWNER", "ADMIN", "MEMBER", "VIEWER"]);
export function workspaceAccounts(env = process.env) {
  try {
    const rows = JSON.parse(env.SHIPOS_WORKSPACES || "[]");
    if (!Array.isArray(rows) || rows.length > 1000) return [];
    const seen = new Set();
    for (const row of rows) {
      if (!row || !validTenant(row.tenant) || typeof row.username !== "string" ||
          !/^[a-zA-Z0-9_.@-]{1,80}$/.test(row.username) || seen.has(row.username) ||
          !/^[a-f0-9]{64}$/.test(row.tokenHash) || !roles.has(row.role)) return [];
      seen.add(row.username);
    }
    return rows;
  } catch { return []; }
}
export function localDemo(req, env = process.env) {
  if (env.SHIPOS_LOCAL_DEMO !== "1" || env.SHIPOS_WORKSPACES) return false;
  const url = new URL(req.url);
  const host = req.headers.get("host") || url.host;
  // Explicitly opt in only on a private, loopback-bound installation. Never publish this mode.
  return /^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(host) &&
    !req.headers.has("forwarded");
}
export function authenticate(req, env = process.env) {
  if (localDemo(req, env)) return { tenant: LOCAL_TENANT, role: "OWNER", demo: true };
  const accounts = workspaceAccounts(env);
  if (!accounts.length) return null;
  const header = req.headers.get("authorization") || "";
  if (header.length > 2048) return null;
  const match = /^Basic ([A-Za-z0-9+/=]+)$/i.exec(header);
  if (!match) return null;
  const raw = Buffer.from(match[1], "base64").toString("utf8");
  const colon = raw.indexOf(":");
  if (colon < 1) return null;
  const username = raw.slice(0, colon), password = raw.slice(colon + 1);
  if (password.length < 32 || password.length > 256) return null;
  const digest = Buffer.from(sha256(password), "hex");
  const account = accounts.find(row => row.username === username);
  const expected = Buffer.from(account?.tokenHash || "0".repeat(64), "hex");
  if (!timingSafeEqual(expected, digest) || !account) return null;
  return { tenant: account.tenant, role: account.role, demo: false };
}
export function allowedOrigin(req, env = process.env) {
  const origin = req.headers.get("origin");
  const site = req.headers.get("sec-fetch-site");
  if (site === "cross-site") return false;
  if (!origin) return site !== "same-site";
  try {
    const expected = localDemo(req, env)
      ? new URL(req.url).protocol + "//" + (req.headers.get("host") || new URL(req.url).host)
      : new URL(env.SHIPOS_PUBLIC_ORIGIN || "").origin;
    return origin === expected;
  } catch { return false; }
}
export function mayAccess(role, method, adminOnly = false) {
  if (adminOnly) return role === "OWNER" || role === "ADMIN";
  return roles.has(role) && (method === "GET" || method === "HEAD" || role !== "VIEWER");
}
export function failure(status, error, headers = {}) {
  return Response.json({ ok: false, error }, { status, headers: { "Cache-Control": "no-store", ...headers } });
}
export function unauthorized() {
  return failure(401, "Workspace authentication required.", { "WWW-Authenticate": 'Basic realm="ShipOS", charset="UTF-8"' });
}
export async function readLimited(req, max = MAX_BODY_BYTES) {
  const length = req.headers.get("content-length");
  if (length && (!/^\d+$/.test(length) || Number(length) > max)) throw new RangeError("Request too large");
  const reader = req.body?.getReader();
  if (!reader) throw new TypeError("JSON body required");
  const chunks = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > max) { await reader.cancel(); throw new RangeError("Request too large"); }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  return Buffer.concat(chunks).toString("utf8");
}
const stringLimits = { repoUrl: 512, repo: 180, name: 120, handle: 254, role: 20, status: 20,
  id: 128, auditId: 128, jobId: 128, label: 80, fixId: 60, plan: 20, action: 40,
  strictness: 20, preset: 60, frequency: 20, resolution: 20, voice: 40, style: 40, kind: 40,
  readme: 300000, liveUrl: 2048, manifest: 300000, manifestPath: 1024 };
export function validBody(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return false;
  for (const [key, max] of Object.entries(stringLimits)) {
    if (key in body && (typeof body[key] !== "string" || body[key].length > max)) return false;
  }
  for (const key of ["enabled", "helpful"]) {
    if (key in body && typeof body[key] !== "boolean") return false;
  }
  if ("files" in body && !(typeof body.files === "string" || (Array.isArray(body.files) &&
      body.files.length <= 10000 && body.files.every(f => typeof f === "string" && f.length <= 1024)))) return false;
  if ("targetSeconds" in body && ![60, 150, 300].includes(body.targetSeconds)) return false;
  if ("scriptJson" in body && (!body.scriptJson || typeof body.scriptJson !== "object" ||
      !Array.isArray(body.scriptJson.scenes) || body.scriptJson.scenes.length > 50)) return false;
  if ("artifacts" in body && (!body.artifacts || typeof body.artifacts !== "object" ||
      Array.isArray(body.artifacts) || Object.values(body.artifacts).some(v => typeof v !== "string"))) return false;
  return true;
}
