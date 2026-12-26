import assert from "node:assert/strict";
import test from "node:test";
import { stripeConfigFromEnv } from "../src/lib/shipos/stripe-config.mjs";

const base = {
  STRIPE_SECRET_KEY: "sk_test_abc123",
  STRIPE_WEBHOOK_SECRET: "whsec_test123",
  STRIPE_PRICE_MONTHLY: "price_monthly1",
  STRIPE_PRICE_LIFETIME: "price_lifetime1",
  STRIPE_PRICE_TEAM: "price_team1",
  SHIPOS_PUBLIC_ORIGIN: "https://shipos.example.com",
  SHIPOS_STRIPE_TEST_MODE: "1",
};

test("a complete test configuration is accepted", () => {
  const conf = stripeConfigFromEnv(base);
  assert.ok(conf);
  assert.equal(conf.live, false);
  assert.equal(conf.origin, "https://shipos.example.com");
});

test("a live key is refused even when everything else is valid (RC1 lock)", () => {
  const conf = stripeConfigFromEnv({ ...base, STRIPE_SECRET_KEY: "sk_live_abc123" });
  assert.equal(conf, null);
});

test("a restricted live key is refused too — the format check is an allowlist", () => {
  assert.equal(stripeConfigFromEnv({ ...base, STRIPE_SECRET_KEY: "rk_live_abc123" }), null);
  assert.equal(stripeConfigFromEnv({ ...base, STRIPE_SECRET_KEY: "rk_test_abc123" }), null);
});

test("a test key without SHIPOS_STRIPE_TEST_MODE=1 is refused", () => {
  const { SHIPOS_STRIPE_TEST_MODE, ...withoutFlag } = base;
  assert.equal(stripeConfigFromEnv(withoutFlag), null);
  assert.equal(stripeConfigFromEnv({ ...base, SHIPOS_STRIPE_TEST_MODE: "0" }), null);
});

test("incomplete or malformed configuration is refused", () => {
  assert.equal(stripeConfigFromEnv({ ...base, STRIPE_WEBHOOK_SECRET: "nope" }), null);
  assert.equal(stripeConfigFromEnv({ ...base, STRIPE_PRICE_TEAM: "" }), null);
  assert.equal(stripeConfigFromEnv({ ...base, STRIPE_PRICE_TEAM: "not-a-price" }), null);
  assert.equal(stripeConfigFromEnv({ ...base, STRIPE_PRICE_TEAM: base.STRIPE_PRICE_MONTHLY }), null);
  assert.equal(stripeConfigFromEnv({ ...base, SHIPOS_PUBLIC_ORIGIN: "http://shipos.example.com" }), null);
  assert.equal(stripeConfigFromEnv({ ...base, SHIPOS_PUBLIC_ORIGIN: "https://user:pw@shipos.example.com" }), null);
  assert.equal(stripeConfigFromEnv({ ...base, SHIPOS_PUBLIC_ORIGIN: "" }), null);
});
