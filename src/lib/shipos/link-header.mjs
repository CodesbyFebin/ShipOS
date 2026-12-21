/**
 * Read the last page number out of a GitHub `Link` header.
 *
 * With per_page=1 the rel="last" page number is the exact total, which is how
 * the commit and release counts are read without paginating.
 */
export function parseLastPage(link) {
  const m = String(link ?? "").match(/[?&]page=(\d+)>;\s*rel="last"/);
  if (!m) return null;
  const n = Number(m[1]);
  return Number.isFinite(n) && n > 0 ? n : null;
}
