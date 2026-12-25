import { readFileSync } from "node:fs";
import { createPublicKey } from "node:crypto";
import { verifyReceipt } from "../src/lib/shipos/signed-receipt.mjs";

const args = process.argv.slice(2);
if (args.length !== 3) {
  console.error("Usage: node scripts/verify-receipt.mjs evidence-file receipt.json trusted-public-key.pem");
  process.exitCode = 2;
} else {
  try {
    const [evidence, receipt, key] = args;
    const valid = verifyReceipt(readFileSync(evidence), JSON.parse(readFileSync(receipt, "utf8")),
      createPublicKey(readFileSync(key)));
    console.log(valid ? "VALID: signature and evidence bytes match trusted key" : "INVALID: evidence or signature rejected");
    process.exitCode = valid ? 0 : 1;
  } catch {
    console.error("INVALID: unable to read or parse verification inputs");
    process.exitCode = 1;
  }
}
