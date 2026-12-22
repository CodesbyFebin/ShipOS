import { createHmac, timingSafeEqual } from "node:crypto";
export function verifyStripeSignature(raw, header, secret, now = Math.floor(Date.now()/1000)) {
  if (!secret || !header || header.length > 4096) return false;
  const parts = header.split(",").map(p => p.split("=", 2));
  const timestamps = parts.filter(([key]) => key === "t").map(([,value]) => value);
  if (timestamps.length !== 1 || !/^\d+$/.test(timestamps[0])) return false;
  if (Math.abs(now - Number(timestamps[0])) > 300) return false;
  const expected = createHmac("sha256", secret).update(`${timestamps[0]}.${raw}`).digest();
  return parts.some(([key,value]) => key === "v1" && /^[a-f0-9]{64}$/.test(value || "") &&
    timingSafeEqual(expected, Buffer.from(value, "hex")));
}
export function activeLicence(state, demo = false, now = Date.now()) {
  return Boolean(state && (demo || state.verifiedPayment) && ["PRO", "TEAM"].includes(state.tier) &&
    (!state.expiresAt || new Date(state.expiresAt).getTime() > now));
}
