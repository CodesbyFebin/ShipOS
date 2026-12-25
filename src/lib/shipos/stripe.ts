import { randomUUID } from "node:crypto";
import { systemDb } from "@/lib/db";
import { activeLicence } from "./stripe-signature.mjs";
import { workspaceAccounts } from "./security.mjs";

type Plan = "monthly" | "lifetime" | "team";
export function stripeConfig() {
  // RC1: live billing remains locked pending independently verified staging.
  const secret = process.env.STRIPE_SECRET_KEY;
  if (secret?.startsWith("sk_live_")) return null;
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  const prices = { monthly: process.env.STRIPE_PRICE_MONTHLY, lifetime: process.env.STRIPE_PRICE_LIFETIME, team: process.env.STRIPE_PRICE_TEAM };
  let origin: string;
  try {
    const url = new URL(process.env.SHIPOS_PUBLIC_ORIGIN || "");
    if (url.protocol !== "https:" || url.username || url.password) return null;
    origin = url.origin;
  } catch { return null; }
  if (!secret || !/^sk_(live|test)_/.test(secret) || !webhookSecret?.startsWith("whsec_") ||
      Object.values(prices).some(p => !p || !/^price_[A-Za-z0-9]+$/.test(p)) || new Set(Object.values(prices)).size !== 3) return null;
  if (secret.startsWith("sk_test_") && process.env.SHIPOS_STRIPE_TEST_MODE !== "1") return null;
  return { secret, webhookSecret, prices: prices as Record<Plan,string>, origin, live: secret.startsWith("sk_live_") };
}
async function stripe(path: string, form?: URLSearchParams, idempotencyKey?: string) {
  const conf = stripeConfig();
  if (!conf) throw new Error("Stripe is not configured");
  const response = await fetch(`https://api.stripe.com/v1/${path}`, {
    method: form ? "POST" : "GET",
    headers: { Authorization: `Bearer ${conf.secret}`, "Stripe-Version": "2025-04-30.basil",
      ...(form ? { "Content-Type": "application/x-www-form-urlencoded" } : {}),
      ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}) },
    body: form, redirect: "error", signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error(`Stripe provider request failed (${response.status})`);
  return response.json();
}
const id = (value: unknown, prefix: string): value is string => typeof value === "string" && new RegExp(`^${prefix}_[A-Za-z0-9_]+$`).test(value);
const planForPrice = (price: string): Plan | undefined => {
  const conf = stripeConfig();
  return conf ? (Object.keys(conf.prices) as Plan[]).find(p => conf.prices[p] === price) : undefined;
};
const tierFor = (plan: Plan) => plan === "team" ? "TEAM" : "PRO";
function hostedUrl(value: unknown, host: string) {
  if (typeof value !== "string") throw new Error("Missing Stripe hosted URL");
  const url = new URL(value);
  if (url.protocol !== "https:" || url.hostname !== host || url.username || url.password) throw new Error("Unexpected Stripe URL");
  return url.href;
}
export async function checkout(tenant: string, plan: Plan) {
  const conf = stripeConfig();
  if (!conf) throw new Error("Stripe is not configured");
  const state = await systemDb.proState.findUnique({ where: { id: tenant } });
  if (activeLicence(state)) throw new Error("Manage the existing paid licence before purchasing another");
  const pending = await systemDb.billingCheckout.upsert({ where: { id: tenant },
    create: { id: tenant, attemptId: randomUUID(), plan }, update: {} });
  if (pending.plan !== plan) throw new Error("Another checkout is pending; cancel it before choosing a different plan");
  if (pending.sessionId) {
    const session = await stripe(`checkout/sessions/${pending.sessionId}`);
    if (session.status === "open") return hostedUrl(session.url, "checkout.stripe.com");
    throw new Error("Checkout is complete or expired; restore or cancel the pending checkout");
  }
  // Stripe idempotency protects retries if the first response was lost.
  const form = new URLSearchParams({
    mode: plan === "lifetime" ? "payment" : "subscription",
    "line_items[0][price]": conf.prices[plan], "line_items[0][quantity]": "1",
    "metadata[shipos_tenant]": tenant, "metadata[shipos_attempt]": pending.attemptId,
    client_reference_id: pending.attemptId, success_url: conf.origin, cancel_url: conf.origin,
  });
  if (state?.stripeCustomerId) form.set("customer", state.stripeCustomerId);
  else if (plan === "lifetime") form.set("customer_creation", "always");
  if (plan !== "lifetime") {
    form.set("subscription_data[metadata][shipos_tenant]", tenant);
    form.set("subscription_data[metadata][shipos_attempt]", pending.attemptId);
  }
  const session = await stripe("checkout/sessions", form, `shipos-${pending.attemptId}`);
  if (!id(session.id, "cs") || session.livemode !== conf.live) throw new Error("Unexpected Stripe session");
  await systemDb.billingCheckout.update({ where: { id: tenant, attemptId: pending.attemptId }, data: { sessionId: session.id } });
  return hostedUrl(session.url, "checkout.stripe.com");
}
export async function portal(tenant: string) {
  const conf = stripeConfig();
  if (!conf) throw new Error("Stripe is not configured");
  const state = await systemDb.proState.findUnique({ where: { id: tenant } });
  if (!id(state?.stripeCustomerId, "cus")) throw new Error("No verified Stripe customer yet");
  const result = await stripe("billing_portal/sessions", new URLSearchParams({ customer: state!.stripeCustomerId!, return_url: conf.origin }));
  return hostedUrl(result.url, "billing.stripe.com");
}
export async function cancelPending(tenant: string) {
  const pending = await systemDb.billingCheckout.findUnique({ where: { id: tenant } });
  if (!pending?.sessionId) return false; // preserve idempotency key if provider response was lost
  const session = await stripe(`checkout/sessions/${pending.sessionId}`);
  if (session.status === "complete") return false;
  if (session.status === "open") await stripe(`checkout/sessions/${pending.sessionId}/expire`, new URLSearchParams());
  await systemDb.billingCheckout.deleteMany({ where: { id: tenant, attemptId: pending.attemptId } });
  return true;
}
async function subscriptionState(subscriptionId: string, tenant: string) {
  if (!id(subscriptionId, "sub")) throw new Error("Invalid Stripe subscription");
  const sub = await stripe(`subscriptions/${subscriptionId}?expand[]=latest_invoice`);
  const line = sub.items?.data?.[0];
  const plan = planForPrice(line?.price?.id);
  const expires = Number(line?.current_period_end);
  if (sub.metadata?.shipos_tenant !== tenant || sub.livemode !== stripeConfig()?.live ||
      sub.items?.data?.length !== 1 || line.quantity !== 1 || !plan || plan === "lifetime") throw new Error("Subscription does not match the workspace plan");
  const paid = sub.status === "active" && sub.latest_invoice?.status === "paid" &&
    Number.isFinite(expires) && expires*1000 > Date.now();
  return { tier: paid ? tierFor(plan) : "FREE", plan: paid ? plan : "", verifiedPayment: paid,
    expiresAt: paid ? new Date(expires*1000) : null, stripeSubscriptionId: subscriptionId, stripeCustomerId: String(sub.customer) };
}
async function checkoutState(sessionId: string, tenant: string, attemptId: string, expectedPlan: string) {
  if (!id(sessionId, "cs")) throw new Error("Invalid Stripe Checkout session");
  const session = await stripe(`checkout/sessions/${sessionId}?expand[]=line_items&expand[]=payment_intent.latest_charge`);
  const line = session.line_items?.data?.[0];
  if (session.metadata?.shipos_tenant !== tenant || session.metadata?.shipos_attempt !== attemptId ||
      session.client_reference_id !== attemptId || session.livemode !== stripeConfig()?.live ||
      session.line_items?.data?.length !== 1 || line?.quantity !== 1 || planForPrice(line?.price?.id) !== expectedPlan ||
      !id(session.customer, "cus")) throw new Error("Checkout does not match the workspace purchase");
  if (session.status !== "complete" || session.payment_status !== "paid") return null;
  if (expectedPlan !== "lifetime") return subscriptionState(session.subscription, tenant);
  const intent = session.payment_intent, charge = intent?.latest_charge;
  if (session.mode !== "payment" || intent?.status !== "succeeded" || !id(intent.id, "pi") ||
      !charge?.paid || charge.refunded || charge.amount_refunded > 0 || charge.disputed) return null;
  return { tier: "PRO", plan: "lifetime", verifiedPayment: true, expiresAt: null,
    stripeCustomerId: String(session.customer), stripePaymentId: String(intent.id), stripeSubscriptionId: null };
}
export async function handleStripeEvent(event: any) {
  if (!id(event?.id, "evt") || event.livemode !== stripeConfig()?.live || typeof event.type !== "string" || !Number.isSafeInteger(event.created)) throw new Error("Invalid Stripe event");
  if (await systemDb.billingEvent.findUnique({ where: { id: event.id } })) return;
  const object = event.data?.object;
  if (!object) throw new Error("Invalid event object");
  if (["checkout.session.completed", "checkout.session.async_payment_succeeded"].includes(event.type)) {
    const pending = await systemDb.billingCheckout.findFirst({ where: { attemptId: String(object.metadata?.shipos_attempt || "") } });
    if (!pending || !workspaceAccounts().some(a => a.tenant === pending.id)) return;
    if (pending.sessionId && pending.sessionId !== object.id) throw new Error("Mismatched checkout session");
    const state = await checkoutState(object.id, pending.id, pending.attemptId, pending.plan);
    if (!state) return;
    await systemDb.$transaction(async tx => {
      if (await tx.billingEvent.findUnique({ where: { id: event.id } })) return;
      const claimed = await tx.billingCheckout.deleteMany({ where: { id: pending.id, attemptId: pending.attemptId } });
      if (claimed.count !== 1) return;
      await tx.proState.upsert({ where: { id: pending.id }, create: { id: pending.id, ...state, activatedAt: new Date(), stripeEventAt: event.created },
        update: { ...state, activatedAt: new Date(), stripeEventAt: event.created } });
      await tx.billingEvent.create({ data: { id: event.id } });
    });
  } else if (["customer.subscription.updated", "customer.subscription.deleted"].includes(event.type)) {
    const existing = await systemDb.proState.findFirst({ where: { stripeSubscriptionId: object.id } });
    if (!existing) return;
    const state = await subscriptionState(object.id, existing.id);
    await systemDb.$transaction(async tx => {
      if (await tx.billingEvent.findUnique({ where: { id: event.id } })) return;
      await tx.proState.updateMany({ where: { id: existing.id, stripeSubscriptionId: object.id, stripeEventAt: { lte: event.created } }, data: { ...state, stripeEventAt: event.created } });
      await tx.billingEvent.create({ data: { id: event.id } });
    });
  } else if (["charge.refunded", "charge.dispute.created"].includes(event.type)) {
    if (!id(object.payment_intent, "pi")) return;
    await systemDb.$transaction(async tx => {
      if (await tx.billingEvent.findUnique({ where: { id: event.id } })) return;
      await tx.proState.updateMany({ where: { stripePaymentId: object.payment_intent },
        data: { tier: "FREE", plan: "", verifiedPayment: false, expiresAt: null, stripeEventAt: event.created } });
      await tx.billingEvent.create({ data: { id: event.id } });
    });
  }
}
export async function restoreVerified(tenant: string) {
  const existing = await systemDb.proState.findUnique({ where: { id: tenant } });
  if (existing?.stripeSubscriptionId) {
    const state = await subscriptionState(existing.stripeSubscriptionId, tenant);
    return systemDb.proState.update({ where: { id: tenant, stripeSubscriptionId: existing.stripeSubscriptionId }, data: state });
  }
  // Lifetime restoration relies on the original verified payment, never an unsigned client action.
  if (existing?.stripePaymentId) {
    const intent = await stripe(`payment_intents/${existing.stripePaymentId}?expand[]=latest_charge`);
    const charge = intent.latest_charge;
    if (intent.status === "succeeded" && charge?.paid && !charge.refunded && !charge.disputed && charge.amount_refunded === 0) return existing;
    return systemDb.proState.update({ where: { id: tenant }, data: { tier: "FREE", plan: "", verifiedPayment: false } });
  }
  return existing;
}
