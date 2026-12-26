import { createHash, createPublicKey, sign, verify } from "node:crypto";

// Sign exact evidence bytes, not a reserialized object.
const domain = "ShipOS evidence receipt v1\n";
function fingerprint(key) {
  return createHash("sha256").update(key.export({ type: "spki", format: "der" })).digest("hex");
}
function message(digest, keyId) {
  return Buffer.from(domain + keyId + "\n" + digest, "utf8");
}
export function signReceipt(bytes, privateKey) {
  const publicKey = createPublicKey(privateKey);
  if (publicKey.asymmetricKeyType !== "ed25519") throw new TypeError("Ed25519 key required");
  const keyId = fingerprint(publicKey);
  const digest = createHash("sha256").update(bytes).digest("hex");
  return { version: 1, algorithm: "Ed25519", keyId, digest,
    signature: sign(null, message(digest, keyId), privateKey).toString("base64") };
}
export function verifyReceipt(bytes, receipt, trustedPublicKey) {
  try {
    const key = trustedPublicKey.type === "public" ? trustedPublicKey : createPublicKey(trustedPublicKey);
    if (key.asymmetricKeyType !== "ed25519" || receipt.version !== 1 || receipt.algorithm !== "Ed25519") return false;
    const keyId = fingerprint(key);
    const digest = createHash("sha256").update(bytes).digest("hex");
    if (receipt.keyId !== keyId || receipt.digest !== digest || typeof receipt.signature !== "string") return false;
    const signature = Buffer.from(receipt.signature, "base64");
    return signature.length === 64 && signature.toString("base64") === receipt.signature &&
      verify(null, message(digest, keyId), key, signature);
  } catch { return false; }
}
