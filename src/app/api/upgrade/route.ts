import { secure } from "@/lib/shipos/workspace";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { normalizeRepoUrl } from "@/lib/shipos/ingest";

export const runtime = "nodejs";
export const maxDuration = 300;

/** POST /api/upgrade — start a README upgrade job. */
async function handlePOST(req: Request) {
  let body: { repoUrl?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const repoUrl = (body.repoUrl ?? "").trim();
  if (!repoUrl) {
    return NextResponse.json({ ok: false, error: "Repository URL is required" }, { status: 400 });
  }

  let normalized: { owner: string; repo: string; url: string };
  try {
    normalized = normalizeRepoUrl(repoUrl);
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Invalid repository URL" },
      { status: 400 }
    );
  }

  const job = await db.upgradeJob.create({
    data: {
      repoUrl: normalized.url,
      owner: normalized.owner,
      repo: normalized.repo,
      status: "processing",
      stage: "queued",
    },
  });

  // The durable worker claims this persisted job.

  return NextResponse.json({ ok: true, id: job.id });
}

/** GET /api/upgrade — recent upgrade jobs (for the history rail). */
async function handleGET() {
  const jobs = await db.upgradeJob.findMany({
    orderBy: { createdAt: "desc" },
    take: 15,
    select: {
      id: true,
      owner: true,
      repo: true,
      repoUrl: true,
      status: true,
      stage: true,
      beforeScore: true,
      afterScore: true,
      hadReadme: true,
      createdAt: true,
    },
  });
  return NextResponse.json(jobs);
}

export const POST = secure(handlePOST, { job: true });

export const GET = secure(handleGET, {});
