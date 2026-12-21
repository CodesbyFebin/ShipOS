import { readLimited, failure } from "@/lib/shipos/security.mjs";
import { verifyStripeSignature } from "@/lib/shipos/stripe-signature.mjs";
import { handleStripeEvent, stripeConfig } from "@/lib/shipos/stripe";
export const runtime = "nodejs";
export async function POST(req: Request) {
  const config = stripeConfig();
  if (!config) return failure(503, "Billing not configured");
  try {
    const raw = await readLimited(req);
    if (!verifyStripeSignature(raw, req.headers.get("stripe-signature"), config.webhookSecret)) return failure(400, "Invalid Stripe signature");
    const event = JSON.parse(raw);
    await handleStripeEvent(event);
    return Response.json({ received: true });
  } catch (err) {
    if (err instanceof RangeError) return failure(413, "Request too large");
    console.error("[shipos billing] webhook failed", err instanceof Error ? err.name : "unknown");
    return failure(503, "Billing verification failed; retry");
  }
}
