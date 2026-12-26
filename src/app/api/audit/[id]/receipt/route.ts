import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { secure } from "@/lib/shipos/workspace";
import { parseKeyRegistry, trustedKeyFor, publicKeyPem, TRUSTED_KEYS_ENV } from "@/lib/shipos/signing-keys.mjs";

export const runtime = "nodejs";

/** GET /api/audit/[id]/receipt — the detached receipt for a finished audit. */
async function handleGET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const job = await db.auditJob.findUnique({ where: { id } });
  if (!job) return NextResponse.json({ ok: false, error: "Audit job not found" }, { status: 404 });

  const receipt = await db.evidenceReceipt.findFirst({
    where: { subjectType: "audit", subjectId: id },
  });
  if (!receipt) {
    return NextResponse.json(
      { ok: false, error: "No receipt for this audit — signing is not configured on this deployment." },
      { status: 404 },
    );
  }

  const registry = parseKeyRegistry(process.env[TRUSTED_KEYS_ENV] ?? "[]");
  const key = trustedKeyFor(registry, receipt.keyId);
  return NextResponse.json({
    ok: true,
    receipt: {
      version: receipt.version,
      algorithm: receipt.algorithm,
      keyId: receipt.keyId,
      digest: receipt.digest,
      signature: receipt.signature,
    },
    publicKeyPem: key ? publicKeyPem(key) : null,
    verifyWith: "node scripts/verify-receipt.mjs <audit-json-file> <receipt.json> <public-key.pem|keys.json>",
  });
}

export const GET = secure(handleGET, {});
