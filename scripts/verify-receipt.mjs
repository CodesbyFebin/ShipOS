import { readFileSync } from "node:fs";
import { createPublicKey } from "node:crypto";
import { verifyReceipt } from "../src/lib/shipos/signed-receipt.mjs";
import { parseKeyRegistry, trustedKeyFor } from "../src/lib/shipos/signing-keys.mjs";

const args = process.argv.slice(2);
if (args.length !== 3) {
  console.error("Usage: node scripts/verify-receipt.mjs evidence-file receipt.json trusted-public-key.pem|keys.json");
  process.exitCode = 2;
} else {
  try {
    const [evidencePath, receiptPath, keyPath] = args;
    const receipt = JSON.parse(readFileSync(receiptPath, "utf8"));
    const rawKey = readFileSync(keyPath, "utf8");
    let key;
    if (/^[\s]*[\[{]/.test(rawKey)) {
      // A registry: pick the entry the receipt names, and only that one.
      key = trustedKeyFor(parseKeyRegistry(rawKey), String(receipt?.keyId ?? ""));
      if (!key) {
        console.error("INVALID: the receipt's keyId is not in the trusted registry");
        process.exitCode = 1;
      }
    } else {
      key = createPublicKey(rawKey);
    }
    if (key) {
      const valid = verifyReceipt(readFileSync(evidencePath), receipt, key);
      console.log(valid ? "VALID: signature and evidence bytes match trusted key" : "INVALID: evidence or signature rejected");
      process.exitCode = valid ? 0 : 1;
    }
  } catch {
    console.error("INVALID: unable to read or parse verification inputs");
    process.exitCode = 1;
  }
}
