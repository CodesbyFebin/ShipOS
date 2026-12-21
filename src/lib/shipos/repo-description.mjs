/**
 * GitHub renders a placeholder description on repositories that have none.
 * The scraper used to store it as if it were the project's own words, which
 * made the "description set" check pass on repositories with no description
 * at all. This rejects the known placeholders.
 */
const BOILERPLATE = [
  /^contribute to .+ development by creating an account on github\.?$/i,
  /^github is where people build software/i,
  /^a repository on github\.?$/i,
  /^no description( provided)?\.?$/i,
  /^description not provided\.?$/i,
];

export function cleanDescription(raw) {
  const text = String(raw ?? "")
    .replace(/\s*-\s*\d[\d,.]*\s*stars?.*$/i, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!text) return "";
  if (BOILERPLATE.some((re) => re.test(text))) return "";
  return text;
}
