/**
 * Signing key material and the trusted public-key registry.
 *
 * signed-receipt.mjs takes a KeyObject; this decides where that key comes from
 * and which public keys a verifier is allowed to trust. Kept pure (env and a
 * file read) so the whole policy can be tested without touching the database.
 *
 *   SHIPOS_SIGNING_KEY       the private key, PEM, inline
 *   SHIPOS_SIGNING_KEY_FILE  the private key, PEM, in a file (0600)
 *   SHIPOS_TRUSTED_KEYS      JSON: [{ keyId, publicKeyPem, status, createdAt }]
 */
import { createHash, createPrivateKey, createPublicKey } from "node:crypto";
import { readFileSync } from "node:fs";

export const SIGNING_KEY_ENV = "SHIPOS_SIGNING_KEY";
export const SIGNING_KEY_FILE_ENV = "SHIPOS_SIGNING_KEY_FILE";
export const TRUSTED_KEYS_ENV = "SHIPOS_TRUSTED_KEYS";

/** Matches the keyId signed-receipt.mjs puts in a receipt. */
export function keyIdFor(key) {
  const publicKey = key.type === "public" ? key : createPublicKey(key);
  return createHash("sha256").update(publicKey.export({ type: "spki", format: "der" })).digest("hex");
}

export function publicKeyPem(key) {
  const publicKey = key.type === "public" ? key : createPublicKey(key);
  return publicKey.export({ type: "spki", format: "pem" });
}

/** Only Ed25519 is accepted — anything else would silently change the receipt format. */
export function parsePrivateKey(pem) {
  const key = createPrivateKey(String(pem));
  if (key.asymmetricKeyType !== "ed25519") throw new TypeError("Ed25519 signing key required");
  return key;
}

/** The active signing key, or null when none is configured (signing stays off). */
export function loadSigningKey(env = process.env) {
  let pem = typeof env[SIGNING_KEY_ENV] === "string" ? env[SIGNING_KEY_ENV].trim() : "";
  if (!pem && typeof env[SIGNING_KEY_FILE_ENV] === "string" && env[SIGNING_KEY_FILE_ENV]) {
    try {
      pem = readFileSync(env[SIGNING_KEY_FILE_ENV], "utf8").trim();
    } catch {
      return null;
    }
  }
  if (!pem) return null;
  try {
    return parsePrivateKey(pem.replace(/\\n/g, "\n"));
  } catch {
    return null;
  }
}

/**
 * Parse the registry. Any malformed entry rejects the whole registry: a half
 * trusted list is worse than none, and a key whose id does not match its own
 * material would let a receipt claim a key it was not signed with.
 */
export function parseKeyRegistry(raw) {
  let rows = raw;
  if (typeof raw === "string") {
    try {
      rows = JSON.parse(raw);
    } catch {
      return [];
    }
  }
  if (rows && !Array.isArray(rows) && Array.isArray(rows.keys)) rows = rows.keys;
  if (!Array.isArray(rows) || rows.length > 500) return [];

  const out = [];
  for (const row of rows) {
    if (!row || typeof row !== "object") return [];
    const { keyId, publicKeyPem: pem, status = "active", createdAt } = row;
    if (typeof keyId !== "string" || !/^[a-f0-9]{64}$/.test(keyId)) return [];
    if (status !== "active" && status !== "retired") return [];
    let key;
    try {
      key = createPublicKey(String(pem));
    } catch {
      return [];
    }
    if (key.asymmetricKeyType !== "ed25519") return [];
    if (keyIdFor(key) !== keyId) return [];
    out.push({ keyId, publicKey: key, publicKeyPem: String(pem), status,
      createdAt: typeof createdAt === "string" ? createdAt : null });
  }
  return out;
}

/** A retired key still verifies old receipts; it just cannot be the active one. */
export function trustedKeyFor(registry, keyId) {
  return registry.find((entry) => entry.keyId === keyId)?.publicKey ?? null;
}

/** The registry entry for the key this deployment signs with. */
export function activeKeyEntry(privateKey, createdAt = null) {
  const publicKey = createPublicKey(privateKey);
  return { keyId: keyIdFor(publicKey), publicKey: publicKey, publicKeyPem: publicKeyPem(publicKey),
    status: "active", createdAt };
}
