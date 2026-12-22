import { activeLicence } from "./stripe-signature.mjs";
import { systemDb } from "@/lib/db";
import { workspaceContext, type Workspace } from "./workspace-context";
import { allowedOrigin, authenticate, failure, mayAccess, readLimited, unauthorized, validBody } from "./security.mjs";

export async function consumeRate(key: string, limit: number, period = 60_000) {
  const now = Date.now(), window = Math.floor(now / period);
  const id = `${key}:${period}:${window}`;
  const expires = new Date((window + 1) * period);
  // Atomic, durable, bounded window. Concurrent requests cannot overshoot the quota.
  const affected = await systemDb.$executeRaw`INSERT INTO "RateBucket" ("id","count","expiresAt")
    VALUES (${id},1,${expires}) ON CONFLICT("id") DO UPDATE SET "count"="count"+1
    WHERE "count" < ${limit}`;
  return affected === 1;
}

export async function validatedRequest(req: Request) {
  if (!["POST", "PATCH", "PUT"].includes(req.method)) return req;
  if (!/^application\/json(?:\s*;|$)/i.test(req.headers.get("content-type") || "")) return failure(415, "JSON content type required");
  try {
    const raw = await readLimited(req);
    if (!validBody(JSON.parse(raw))) return failure(400, "Invalid request fields");
    return new Request(req.url, { method: req.method, headers: req.headers, body: raw, signal: req.signal });
  } catch (err) { return failure(err instanceof RangeError ? 413 : 400, err instanceof RangeError ? "Request too large" : "Invalid JSON body"); }
}

export function secure<C = unknown>(handler: (req: Request, context: C) => Promise<Response>, options: { admin?: boolean; demo?: boolean; job?: boolean; paid?: "PRO" | "TEAM" } = {}) {
  return async (req: Request, context: C) => {
    try {
      const auth = authenticate(req);
      if (!auth) return unauthorized();
      if (!mayAccess(auth.role, req.method, options.admin)) return failure(403, "Insufficient workspace role");
      if (!allowedOrigin(req)) return failure(403, "Cross-origin request refused");
      if (options.demo && !auth.demo) return failure(503, "Simulated render cloud is local-demo only. Use the browser recorder for real video.");
      if (options.paid && !auth.demo) {
        const licence = await systemDb.proState.findUnique({ where: { id: auth.tenant } });
        if (!activeLicence(licence) || (options.paid === "TEAM" && licence?.tier !== "TEAM")) return failure(403, "Verified paid licence required");
      }
      const read = req.method === "GET" || req.method === "HEAD";
      if (!await consumeRate(`workspace:${auth.tenant}:${read ? "read" : "write"}`, read ? 600 : 30)) {
        return failure(429, "Workspace request limit reached", { "Retry-After": "60" });
      }
      if (options.job) {
        const where = { tenantId: auth.tenant, status: "processing" };
        const pending = (await Promise.all([
          systemDb.shipProject.count({ where }), systemDb.auditJob.count({ where }), systemDb.upgradeJob.count({ where }),
          systemDb.optimizeJob.count({ where }), systemDb.demoJob.count({ where }),
        ])).reduce((sum, n) => sum + n, 0);
        if (pending >= 10 || !await consumeRate(`jobs:${auth.tenant}`, 5) ||
            !await consumeRate(`jobs-daily:${auth.tenant}`, 50, 86_400_000)) {
          return failure(429, "Job capacity reached; retry later", { "Retry-After": "60" });
        }
      }
      const validated = await validatedRequest(req);
      if (validated instanceof Response) return validated;
      const response = await workspaceContext.run(auth as Workspace, () => handler(validated, context));
      response.headers.set("Cache-Control", "private, no-store");
      return response;
    } catch (error) {
      console.error("[shipos] request failed", error instanceof Error ? error.name : "unknown");
      return failure(503, "Request could not be completed");
    }
  };
}
