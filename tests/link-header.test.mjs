import assert from "node:assert/strict";
import test from "node:test";
import { parseLastPage } from "../src/lib/shipos/link-header.mjs";

test("reads the last page from a real multi-page Link header", () => {
  const link =
    '<https://api.github.com/repositories/1/commits?sha=main&per_page=1&page=2>; rel="next", ' +
    '<https://api.github.com/repositories/1/commits?sha=main&per_page=1&page=3071>; rel="last"';
  assert.equal(parseLastPage(link), 3071);
});

test("returns null for a single-page result", () => {
  assert.equal(parseLastPage('<https://api.github.com/x?per_page=1&page=1>; rel="first"'), null);
});

test("returns null rather than NaN for junk", () => {
  assert.equal(parseLastPage(""), null);
  assert.equal(parseLastPage(null), null);
  assert.equal(parseLastPage("not a link header"), null);
  assert.equal(parseLastPage('<https://x?page=abc>; rel="last"'), null);
  assert.equal(parseLastPage('<https://x?page=0>; rel="last"'), null);
});
