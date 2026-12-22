import { secure } from "@/lib/shipos/workspace";
// ─────────────────────────────────────────────────────────────────────────────
// GET    /api/demo/[id] — full demo job (script + meta), polled by the client.
// DELETE /api/demo/[id] — remove a demo run from the history rail.
// ─────────────────────────────────────────────────────────────────────────────
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { toDemoJobResponse } from "@/lib/shipos/demo-runner";

async function handleGET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const job = await db.demoJob.findUnique({ where: { id } });
  if (!job) {
    return NextResponse.json({ ok: false, error: "Demo job not found" }, { status: 404 });
  }
  return NextResponse.json(toDemoJobResponse(job));
}

async function handleDELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    await db.demoJob.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false, error: "Demo job not found" }, { status: 404 });
  }
}

export const GET = secure(handleGET, {});

export const DELETE = secure(handleDELETE, {});
