import assert from "node:assert/strict";
import test from "node:test";
import { generateKeyPairSync } from "node:crypto";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  activeKeyEntry, keyIdFor, loadSigningKey, parseKeyRegistry, publicKeyPem, trustedKeyFor,
} from "../src/lib/shipos/signing-keys.mjs";
import { signReceipt, verifyReceipt } from "../src/lib/shipos/signed-receipt.mjs";

const ed = () => generateKeyPairSync("ed25519");
const entryFor = (publicKey, extra = {}) => ({
  keyId: keyIdFor(publicKey), publicKeyPem: publicKeyPem(publicKey), status: "active", ...extra,
});

test("the registry keyId is the one a receipt carries", () => {
  const { privateKey, publicKey } = ed();
  const receipt = signReceipt(Buffer.from("evidence"), privateKey);
  assert.equal(receipt.keyId, keyIdFor(publicKey));
  const registry = parseKeyRegistry([entryFor(publicKey)]);
  const key = trustedKeyFor(registry, receipt.keyId);
  assert.ok(key);
  assert.equal(verifyReceipt(Buffer.from("evidence"), receipt, key), true);
});

test("a registry entry whose keyId does not match its key is rejected outright", () => {
  const { publicKey } = ed();
  const wrong = { ...entryFor(publicKey), keyId: "a".repeat(64) };
  assert.deepEqual(parseKeyRegistry([wrong]), []);
});

test("one malformed entry rejects the whole registry", () => {
  const a = ed(), b = ed();
  assert.deepEqual(parseKeyRegistry([entryFor(a.publicKey), { keyId: "short", publicKeyPem: publicKeyPem(b.publicKey) }]), []);
  assert.deepEqual(parseKeyRegistry([entryFor(a.publicKey), { ...entryFor(b.publicKey), status: "unknown" }]), []);
  assert.deepEqual(parseKeyRegistry("not json"), []);
  assert.deepEqual(parseKeyRegistry([{ keyId: keyIdFor(a.publicKey), publicKeyPem: "not a key" }]), []);
});

test("a non-Ed25519 key is refused", () => {
  const rsa = generateKeyPairSync("rsa", { modulusLength: 2048 });
  assert.deepEqual(parseKeyRegistry([entryFor(rsa.publicKey)]), []);
});

test("a retired key still verifies, and an unknown keyId does not", () => {
  const old = ed(), current = ed();
  const registry = parseKeyRegistry([entryFor(old.publicKey, { status: "retired" }), entryFor(current.publicKey)]);
  assert.equal(registry.length, 2);
  const receipt = signReceipt(Buffer.from("old evidence"), old.privateKey);
  const key = trustedKeyFor(registry, receipt.keyId);
  assert.ok(key);
  assert.equal(verifyReceipt(Buffer.from("old evidence"), receipt, key), true);
  assert.equal(trustedKeyFor(registry, "b".repeat(64)), null);
});

test("the active key entry describes the signing key", () => {
  const { privateKey, publicKey } = ed();
  const entry = activeKeyEntry(privateKey);
  assert.equal(entry.keyId, keyIdFor(publicKey));
  assert.equal(entry.status, "active");
  assert.match(entry.publicKeyPem, /BEGIN PUBLIC KEY/);
});

test("loadSigningKey reads inline PEM, a key file, or nothing", () => {
  const { privateKey } = ed();
  const pem = privateKey.export({ type: "pkcs8", format: "pem" });
  assert.ok(loadSigningKey({ SHIPOS_SIGNING_KEY: pem }));
  assert.equal(loadSigningKey({}), null);
  assert.equal(loadSigningKey({ SHIPOS_SIGNING_KEY: "garbage" }), null);
  assert.equal(loadSigningKey({ SHIPOS_SIGNING_KEY_FILE: "/nonexistent/key.pem" }), null);
  const dir = mkdtempSync(join(tmpdir(), "shipos-key-"));
  try {
    const file = join(dir, "key.pem");
    writeFileSync(file, pem);
    assert.ok(loadSigningKey({ SHIPOS_SIGNING_KEY_FILE: file }));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("a non-Ed25519 private key is refused by loadSigningKey", () => {
  const rsa = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const pem = rsa.privateKey.export({ type: "pkcs8", format: "pem" });
  assert.equal(loadSigningKey({ SHIPOS_SIGNING_KEY: pem }), null);
});
