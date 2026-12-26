/**
 * Receipts for finished audits.
 *
 * The receipt is over the exact `auditJson` string that was persisted — the same
 * bytes a caller downloads from /api/audit/[id] — so verification needs nothing
 * but the evidence, the receipt and a trusted public key. Signing happens in the
 * same step that marks the job ready, never on read: evidence that can change
 * between read and sign is not evidence.
 */
import { systemDb } from "@/lib/db";
import { signReceipt } from "./signed-receipt.mjs";
import { loadSigningKey } from "./signing-keys.mjs";

export type StoredReceipt = {
  version: number;
  algorithm: string;
  keyId: string;
  digest: string;
  signature: string;
};

/**
 * Sign the stored audit result and persist the receipt.
 * Returns null when no signing key is configured — audits still complete, they
 * are just unsigned, and the API says so.
 */
export async function signAuditEvidence(jobId: string): Promise<StoredReceipt | null> {
  const key = loadSigningKey();
  if (!key) return null;
  const job = await systemDb.auditJob.findUnique({ where: { id: jobId } });
  if (!job || job.status !== "ready" || !job.auditJson) return null;

  const receipt = signReceipt(Buffer.from(job.auditJson, "utf8"), key) as StoredReceipt;
  await systemDb.evidenceReceipt.upsert({
    where: {
      tenantId_subjectType_subjectId: {
        tenantId: job.tenantId,
        subjectType: "audit",
        subjectId: job.id,
      },
    },
    create: { tenantId: job.tenantId, subjectType: "audit", subjectId: job.id, ...receipt },
    update: { ...receipt },
  });
  return receipt;
}
