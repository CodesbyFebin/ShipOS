import { currentWorkspace } from "@/lib/shipos/workspace-context";
import { activeLicence } from "@/lib/shipos/stripe-signature.mjs";
import { secure } from "@/lib/shipos/workspace";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
  migratedApiKeyFields,
  newApiKey,
  storedApiKeyFields,
  toCreatedApiKey,
  toPublicApiKey,
} from "@/lib/shipos/api-keys.mjs";

export const runtime = "nodejs";


async function maybeMigrate(record: { id: string; key: string; keyPrefix: string; keyLast4: string }) {
  const next = migratedApiKeyFields(record);
  if (!next) return record;
  return db.apiKey.update({ where: { id: record.id }, data: next });
}

/** GET /api/apikeys — list keys with secret material masked. */
async function handleGET(req: Request) {

  const items = await db.apiKey.findMany({ orderBy: { createdAt: "desc" } });
  const published: ReturnType<typeof toPublicApiKey>[] = [];
  for (const item of items) {
    const record = await maybeMigrate(item);
    published.push(toPublicApiKey(record));
  }
  return NextResponse.json(published);
}

/** POST /api/apikeys — generate a key. body: { label }. Full secret is returned only here. */
async function handlePOST(req: Request) {
  const scope = currentWorkspace();
  const licence = await db.proState.findUnique({ where: { id: "main" } });
  if (!scope.demo && (!activeLicence(licence) || licence?.tier !== "TEAM")) return NextResponse.json({ ok: false, error: "Verified TEAM licence required" }, { status: 403 });

  let body: { label?: string };
  try {
    body = await req.json();
  } catch {
    body = {};
  }
  const label = (body.label ?? "").trim().slice(0, 40) || "default";
  const secret = newApiKey();
  const item = await db.$transaction(async tx => {
    if (await tx.apiKey.count() >= 5) return null;
    return tx.apiKey.create({ data: { ...storedApiKeyFields(secret), label } });
  });
  if (!item) return NextResponse.json({ ok: false, error: "Key limit reached (5). Delete one first." }, { status: 409 });
  return NextResponse.json(toCreatedApiKey(item, secret));
}

/** DELETE /api/apikeys?id=... */
async function handleDELETE(req: Request) {

  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ ok: false, error: "id required" }, { status: 400 });
  try {
    await db.apiKey.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false, error: "Not found" }, { status: 404 });
  }
}

export const GET = secure(handleGET, { admin: true });

export const POST = secure(handlePOST, { admin: true });

export const DELETE = secure(handleDELETE, { admin: true });
