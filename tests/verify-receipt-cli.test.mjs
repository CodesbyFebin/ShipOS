import { test } from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { signReceipt } from "../src/lib/shipos/signed-receipt.mjs";

test("standalone verifier accepts trusted evidence and rejects tampering", () => {
  const dir = mkdtempSync(join(tmpdir(), "shipos-receipt-"));
  try {
    const { privateKey, publicKey } = generateKeyPairSync("ed25519");
    const bytes = Buffer.from("actual evidence bytes");
    const paths = ["evidence", "receipt.json", "public.pem"].map(name => join(dir, name));
    writeFileSync(paths[0], bytes);
    writeFileSync(paths[1], JSON.stringify(signReceipt(bytes, privateKey)));
    writeFileSync(paths[2], publicKey.export({ type: "spki", format: "pem" }));
    const cli = fileURLToPath(new URL("../scripts/verify-receipt.mjs", import.meta.url));
    const run = (...args) => spawnSync(process.execPath, [cli, ...args], { encoding: "utf8" });
    assert.equal(run(...paths).status, 0);
    writeFileSync(paths[0], "modified evidence");
    assert.equal(run(...paths).status, 1);
    assert.equal(run().status, 2);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
