import { secure } from "@/lib/shipos/workspace";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export const runtime = "nodejs";

/** POST /api/feedback — "was this fix helpful?". body: { fixId, helpful } */
async function handlePOST(req: Request) {
  let body: { fixId?: string; helpful?: boolean };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }
  if (!body.fixId || typeof body.helpful !== "boolean") return NextResponse.json({ ok: false, error: "fixId required" }, { status: 400 });
  await db.feedback.create({ data: { fixId: String(body.fixId).slice(0, 60), helpful: body.helpful } });
  return NextResponse.json({ ok: true });
}

/** GET /api/feedback — aggregate helpfulness per fix (analytics). */
async function handleGET() {
  const rows = await db.feedback.groupBy({
    by: ["fixId"],
    _count: { _all: true },
    where: { helpful: true },
  });
  const total = await db.feedback.count();
  return NextResponse.json({ total, helpful: rows.map((r) => ({ fixId: r.fixId, count: r._count._all })) });
}

export const POST = secure(handlePOST, {});

export const GET = secure(handleGET, {});
