import { describe, expect, it } from "vitest";
import { parseLastPage } from "../src/lib/shipos/scrape";

/**
 * The commit and release counts come from a GitHub `Link` header: with
 * per_page=1 the rel="last" page number is the total. These tests pin the
 * parsing, including the shapes GitHub actually sends.
 */
describe("parseLastPage", () => {
  it("reads the last page from a real multi-page Link header", () => {
    const link =
      '<https://api.github.com/repositories/1/commits?sha=main&per_page=1&page=2>; rel="next", ' +
      '<https://api.github.com/repositories/1/commits?sha=main&per_page=1&page=3071>; rel="last"';
    expect(parseLastPage(link)).toBe(3071);
  });

  it("handles a single-page result with no rel=last", () => {
    const link = '<https://api.github.com/repositories/1/commits?sha=main&per_page=1&page=1>; rel="first"';
    expect(parseLastPage(link)).toBeNull();
  });

  it("returns null for an empty header", () => {
    expect(parseLastPage("")).toBeNull();
  });

  it("returns null rather than NaN for junk", () => {
    expect(parseLastPage("not a link header")).toBeNull();
    expect(parseLastPage('<https://x?page=abc>; rel="last"')).toBeNull();
    expect(parseLastPage('<https://x?page=0>; rel="last"')).toBeNull();
  });

  it("does not confuse a page query with another parameter", () => {
    const link = '<https://api.github.com/x?per_page=1&page=42>; rel="last"';
    expect(parseLastPage(link)).toBe(42);
  });
});
