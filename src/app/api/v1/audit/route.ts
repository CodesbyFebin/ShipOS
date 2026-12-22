import { consumeRate, validatedRequest } from "@/lib/shipos/workspace";
import { workspaceContext } from "@/lib/shipos/workspace-context";
import { localDemo, workspaceAccounts, failure } from "@/lib/shipos/security.mjs";
import { NextResponse } from "next/server";
import { db, systemDb } from "@/lib/db";
import { normalizeRepoUrl, ingestRepo, RepoNotFoundError } from "@/lib/shipos/ingest";
import { fetchRaw } from "@/lib/shipos/scrape";
import { auditRepo, type AuditScan } from "@/lib/shipos/repo-audit";
import { DEFAULT_STRICTNESS, type Strictness } from "@/lib/shipos/audit-types";
import { hashApiKey, isPlainApiKey, storedApiKeyFields } from "@/lib/shipos/api-keys.mjs";

export const runtime = "nodejs";
export const maxDuration = 120;

/**
 * POST /api/v1/audit — Public API (PRO TEAM).
 * Header: x-api-key: skos_...
 * body: { repoUrl, strictness? }
 * Synchronous: returns the full audit JSON. Counts against key usage.
 */
export async function POST(req: Request) {
  const apiKey = req.headers.get("x-api-key") ?? "";
  if (!/^skos_[a-zA-Z0-9]{32}$/.test(apiKey)) {
    return NextResponse.json(
      { ok: false, error: "Missing or malformed x-api-key header. Generate a key in the PRO hub." },
      { status: 401 }
    );
  }
  if (!await consumeRate("v1-auth-global", 600)) return failure(429, "API authentication capacity exceeded");
  const hashed = hashApiKey(apiKey);
  let key = await systemDb.apiKey.findUnique({ where: { key: hashed } });
  if (!key && localDemo(req)) {
    const legacy = await systemDb.apiKey.findUnique({ where: { key: apiKey } });
    if (legacy && legacy.tenantId === "main" && isPlainApiKey(legacy.key)) {
      key = await systemDb.apiKey.update({
        where: { id: legacy.id },
        data: storedApiKeyFields(apiKey),
      });
    }
  }
  if (!key) {
    return NextResponse.json({ ok: false, error: "Unknown API key" }, { status: 401 });
  }

  const demo = localDemo(req) && key.tenantId === "main";
  if (!demo) {
    if (!workspaceAccounts().some(a => a.tenant === key.tenantId)) return failure(401, "Inactive workspace");
    const plan = await systemDb.proState.findUnique({ where: { id: key.tenantId } });
    if (!plan?.verifiedPayment || plan.tier !== "TEAM" || (plan.expiresAt && plan.expiresAt <= new Date())) return failure(403, "Active verified TEAM licence required");
  }
  if (!await consumeRate(`v1:${key.tenantId}`, 10)) return failure(429, "Audit API limit reached", { "Retry-After": "60" });
  if (!await consumeRate(`v1daily:${key.tenantId}`, 100, 86_400_000)) return failure(429, "Daily audit API limit reached");
  const checked = await validatedRequest(req);
  if (checked instanceof Response) return checked;
  req = checked;
  const authenticatedKey = key;
  return workspaceContext.run({ tenant: key.tenantId, role: "MEMBER", demo }, async () => {
  let body: { repoUrl?: string; strictness?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }
  const strictness: Strictness =
    body.strictness === "lenient" || body.strictness === "strict" ? body.strictness : DEFAULT_STRICTNESS;

  let normalized: { owner: string; repo: string; url: string };
  try {
    normalized = normalizeRepoUrl(String(body.repoUrl ?? ""));
  } catch (err) {
    return NextResponse.json({ ok: false, error: err instanceof Error ? err.message : "Invalid repo URL" }, { status: 400 });
  }

  try {
    const repo = await ingestRepo(normalized.url);
    const wfNames = repo.ciWorkflows.slice(0, 4);
    const [wfResults] = await Promise.all([
      Promise.all(
        wfNames.map(async (name) => ({
          name,
          content: (await fetchRaw(repo.owner, repo.repo, repo.defaultBranch, `.github/workflows/${name}`)) ?? "",
        }))
      ),
    ]);
    const scan: AuditScan = { workflowContents: wfResults.filter((w) => w.content), raws: {} };
    if (repo.rootFiles.some((f) => /^tsconfig\.json$/i.test(f))) {
      repo.tsconfigRaw = await fetchRaw(repo.owner, repo.repo, repo.defaultBranch, "tsconfig.json");
    }
    const dockerfile = repo.rootFiles.find((name) => /^dockerfile$/i.test(name));
    if (dockerfile) {
      const raw = await fetchRaw(repo.owner, repo.repo, repo.defaultBranch, dockerfile);
      if (raw) scan.raws.Dockerfile = raw;
    }
    const audit = auditRepo(repo, scan, strictness);

    await db.apiKey.update({
      where: { id: authenticatedKey.id },
      data: { usageCount: { increment: 1 }, lastUsedAt: new Date() },
    });

    return NextResponse.json({
      ok: true,
      owner: repo.owner,
      repo: repo.repo,
      score: audit.score,
      grade: audit.grade,
      percentile: audit.percentile,
      strictness: audit.strictness,
      breakdown: audit.categories.map((c) => ({ id: c.id, name: c.name, score: c.score, max: c.max })),
      stats: audit.stats,
      risks: audit.risks,
      roadmap: audit.roadmap,
      fixes: audit.fixes,
    });
  } catch (err) {
    if (err instanceof RepoNotFoundError) {
      return NextResponse.json({ ok: false, error: err.message }, { status: 404 });
    }
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Audit failed" },
      { status: 502 }
    );
  }
  });
}
