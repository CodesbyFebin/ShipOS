/**
 * Read a star count out of a claim.
 *
 * The verifier used to parse a number only when it sat immediately before the
 * word "stars", and verified anything else unconditionally — so
 * "Has 1,000,000 GitHub stars" passed on a 2,712-star repository.
 *
 * Allows up to two words between the number and "stars" ("1,000,000 GitHub
 * stars", "2.7k total stars"), understands k and m, and returns null when the
 * claim carries no checkable number at all.
 */
export function parseStarCount(text) {
  const m = String(text ?? "").match(/(\d[\d.,]*)\s*([km])?\b(?:\s+[a-z][\w-]*){0,2}\s+stars?\b/i);
  if (!m) return null;
  const n = Number.parseFloat(m[1].replace(/,/g, ""));
  if (!Number.isFinite(n)) return null;
  const unit = (m[2] ?? "").toLowerCase();
  return unit === "k" ? n * 1000 : unit === "m" ? n * 1_000_000 : n;
}

/** True when the claim mentions stars at all. */
export function mentionsStars(text) {
  return /star/i.test(String(text ?? ""));
}
