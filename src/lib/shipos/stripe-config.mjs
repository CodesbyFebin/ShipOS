/**
 * Stripe configuration, read from the environment.
 *
 * Pure — no network, no database — so the RC1 billing lock can be tested without
 * a Stripe account. stripe.ts wraps this and adds the client.
 *
 * RC1 posture: live billing stays locked until staging is independently
 * verified. Only a test-mode key may be configured, and only with
 * SHIPOS_STRIPE_TEST_MODE=1.
 */
export const PLANS = ["monthly", "lifetime", "team"];

export function stripeConfigFromEnv(env = process.env) {
  const secret = env.STRIPE_SECRET_KEY;
  // Blocked before anything else: a live key must never configure billing yet.
  if (typeof secret === "string" && secret.startsWith("sk_live_")) return null;

  const webhookSecret = env.STRIPE_WEBHOOK_SECRET;
  const prices = {
    monthly: env.STRIPE_PRICE_MONTHLY,
    lifetime: env.STRIPE_PRICE_LIFETIME,
    team: env.STRIPE_PRICE_TEAM,
  };

  let origin;
  try {
    const url = new URL(env.SHIPOS_PUBLIC_ORIGIN || "");
    if (url.protocol !== "https:" || url.username || url.password) return null;
    origin = url.origin;
  } catch {
    return null;
  }

  // An allowlist, not a blocklist: only sk_test_ can pass, so a restricted live
  // key (rk_live_) or any future prefix is refused by the format check too.
  if (
    !secret ||
    !/^sk_(live|test)_/.test(secret) ||
    !webhookSecret?.startsWith("whsec_") ||
    Object.values(prices).some((p) => !p || !/^price_[A-Za-z0-9]+$/.test(p)) ||
    new Set(Object.values(prices)).size !== 3
  ) {
    return null;
  }

  if (secret.startsWith("sk_test_") && env.SHIPOS_STRIPE_TEST_MODE !== "1") return null;

  return {
    secret,
    webhookSecret,
    prices,
    origin,
    live: secret.startsWith("sk_live_"),
  };
}
