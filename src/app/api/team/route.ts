import { currentWorkspace } from "@/lib/shipos/workspace-context";
import { secure } from "@/lib/shipos/workspace";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export const runtime = "nodejs";

const ROLES = ["OWNER", "ADMIN", "MEMBER", "VIEWER"];

/** GET /api/team — member list. */
async function handleGET() {
  const items = await db.teamMember.findMany({ orderBy: { createdAt: "asc" } });
  return NextResponse.json(
    items.map((m) => ({
      id: m.id,
      name: m.name,
      handle: m.handle,
      role: m.role,
      status: m.status,
      createdAt: m.createdAt.toISOString(),
    }))
  );
}

/** POST /api/team — invite a member. body: { name, handle, role? } */
async function handlePOST(req: Request) {
  let body: { name?: string; handle?: string; role?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }
  const handle = (body.handle ?? "").trim().replace(/^@/, "");
  if (!handle) return NextResponse.json({ ok: false, error: "GitHub handle or email required" }, { status: 400 });
  const name = (body.name ?? "").trim().slice(0, 60) || handle;
  const role = ROLES.includes(String(body.role)) ? String(body.role) : "MEMBER";
  if (currentWorkspace().role !== "OWNER" && ["OWNER", "ADMIN"].includes(role)) return NextResponse.json({ ok: false, error: "Only an owner may assign privileged roster roles" }, { status: 403 });
  const item = await db.$transaction(async tx => {
    if (await tx.teamMember.count() >= 10) return null;
    return tx.teamMember.create({ data: { name, handle, role, status: "invited" } });
  });
  if (!item) return NextResponse.json({ ok: false, error: "Team is full (10 members)" }, { status: 409 });
  return NextResponse.json({
    ok: true,
    id: item.id,
    name: item.name,
    handle: item.handle,
    role: item.role,
    status: item.status,
    createdAt: item.createdAt.toISOString(),
  });
}

/** PATCH /api/team — change role / accept invite. body: { id, role?, status? } */
async function handlePATCH(req: Request) {
  let body: { id?: string; role?: string; status?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }
  if (!body.id) return NextResponse.json({ ok: false, error: "id required" }, { status: 400 });
  const data: { role?: string; status?: string } = {};
  if (body.role && ROLES.includes(body.role)) data.role = body.role;
  if (body.status === "active" || body.status === "invited") data.status = body.status;
  try {
    if (currentWorkspace().role !== "OWNER" && (["OWNER","ADMIN"].includes(data.role || "") || await db.teamMember.findFirst({ where: { id: body.id, role: { in: ["OWNER","ADMIN"] } } }))) return NextResponse.json({ ok: false, error: "Owner approval required" }, { status: 403 });
    await db.teamMember.update({ where: { id: body.id }, data });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false, error: "Not found" }, { status: 404 });
  }
}

/** DELETE /api/team?id=... */
async function handleDELETE(req: Request) {
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ ok: false, error: "id required" }, { status: 400 });
  try {
    if (currentWorkspace().role !== "OWNER" && await db.teamMember.findFirst({ where: { id, role: { in: ["OWNER","ADMIN"] } } })) return NextResponse.json({ ok: false, error: "Owner approval required" }, { status: 403 });
    await db.teamMember.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false, error: "Not found" }, { status: 404 });
  }
}

export const GET = secure(handleGET, { admin: true });

export const POST = secure(handlePOST, { admin: true });

export const PATCH = secure(handlePATCH, { admin: true });

export const DELETE = secure(handleDELETE, { admin: true });
