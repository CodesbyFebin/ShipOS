import { NextResponse } from "next/server";
import { loadSigningKey, parseKeyRegistry, activeKeyEntry, TRUSTED_KEYS_ENV } from "@/lib/shipos/signing-keys.mjs";

export const runtime = "nodejs";

/**
 * GET /api/evidence/keys — the public keys a verifier may trust.
 *
 * Deliberately unauthenticated: a public key is public, and a verifier that has
 * to authenticate cannot check evidence independently. Private key material is
 * never returned — only the SPKI public key and its fingerprint.
 */
export async function GET() {
  const registry = parseKeyRegistry(process.env[TRUSTED_KEYS_ENV] ?? "[]");
  const active = loadSigningKey();
  const keys = registry.map((k) => ({
    keyId: k.keyId,
    publicKeyPem: k.publicKeyPem,
    status: k.status,
    createdAt: k.createdAt,
  }));
  if (active) {
    const entry = activeKeyEntry(active);
    if (!keys.some((k) => k.keyId === entry.keyId)) {
      keys.push({ keyId: entry.keyId, publicKeyPem: entry.publicKeyPem, status: "active", createdAt: null });
    }
  }
  return NextResponse.json({ ok: true, keys }, { headers: { "Cache-Control": "no-store" } });
}
