import { test } from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { signReceipt, verifyReceipt } from "../src/lib/shipos/signed-receipt.mjs";

test("Ed25519 receipt verifies exact evidence with pinned public key", () => {
  const { privateKey, publicKey } = generateKeyPairSync("ed25519");
  const bytes = Buffer.from('{"tenant":"a","job":"123"}');
  const receipt = signReceipt(bytes, privateKey);
  assert.equal(verifyReceipt(bytes, receipt, publicKey), true);
  assert.equal(verifyReceipt(Buffer.from("changed"), receipt, publicKey), false);
  assert.equal(verifyReceipt(bytes, {...receipt, version: 2}, publicKey), false);
  assert.equal(verifyReceipt(bytes, {...receipt, signature: "invalid"}, publicKey), false);
  const other = generateKeyPairSync("ed25519");
  assert.equal(verifyReceipt(bytes, receipt, other.publicKey), false);
});
