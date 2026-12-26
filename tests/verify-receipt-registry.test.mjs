import assert from "node:assert/strict";
import test from "node:test";
import { generateKeyPairSync } from "node:crypto";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { signReceipt } from "../src/lib/shipos/signed-receipt.mjs";
import { keyIdFor, publicKeyPem } from "../src/lib/shipos/signing-keys.mjs";

test("the verifier accepts a registry file and picks the key the receipt names", () => {
  const dir = mkdtempSync(join(tmpdir(), "shipos-registry-"));
  try {
    const current = generateKeyPairSync("ed25519");
    const retired = generateKeyPairSync("ed25519");
    const evidence = Buffer.from("evidence signed with the retired key");
    const [evPath, receiptPath, registryPath] = ["ev", "receipt.json", "keys.json"].map(n => join(dir, n));
    writeFileSync(evPath, evidence);
    writeFileSync(receiptPath, JSON.stringify(signReceipt(evidence, retired.privateKey)));
    writeFileSync(registryPath, JSON.stringify({ keys: [
      { keyId: keyIdFor(current.publicKey), publicKeyPem: publicKeyPem(current.publicKey), status: "active" },
      { keyId: keyIdFor(retired.publicKey), publicKeyPem: publicKeyPem(retired.publicKey), status: "retired" },
    ] }));
    const cli = fileURLToPath(new URL("../scripts/verify-receipt.mjs", import.meta.url));
    const run = () => spawnSync(process.execPath, [cli, evPath, receiptPath, registryPath], { encoding: "utf8" });
    assert.equal(run().status, 0, "retired key in the registry still verifies");

    // A registry without the receipt's key must not verify.
    writeFileSync(registryPath, JSON.stringify([{ keyId: keyIdFor(current.publicKey), publicKeyPem: publicKeyPem(current.publicKey), status: "active" }]));
    const rejected = run();
    assert.equal(rejected.status, 1);
    assert.match(rejected.stderr, /not in the trusted registry/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
