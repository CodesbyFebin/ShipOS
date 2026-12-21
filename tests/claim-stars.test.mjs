import assert from "node:assert/strict";
import test from "node:test";
import { parseStarCount, mentionsStars } from "../src/lib/shipos/claim-stars.mjs";

test("reads a star count the repository actually has", () => {
  assert.equal(parseStarCount("Has 2712 stars"), 2712);
  assert.equal(parseStarCount("2,712 stars"), 2712);
});

test("reads a count with a word between the number and 'stars'", () => {
  assert.equal(parseStarCount("Has 1,000,000 GitHub stars"), 1000000);
  assert.equal(parseStarCount("2.7k total stars"), 2700);
  assert.equal(parseStarCount("Hosted on GitHub with 2712 stars and 120 forks"), 2712);
});

test("understands the k and m suffixes", () => {
  assert.equal(parseStarCount("50k stars"), 50000);
  assert.equal(parseStarCount("1.5m stars"), 1500000);
});

test("returns null when the claim carries no checkable number", () => {
  assert.equal(parseStarCount("Popular, with many stars"), null);
  assert.equal(parseStarCount("Star the repo"), null);
  assert.equal(parseStarCount(""), null);
  assert.equal(parseStarCount(null), null);
});

test("mentionsStars is the guard the verifier branches on", () => {
  assert.equal(mentionsStars("Has 2712 stars"), true);
  assert.equal(mentionsStars("Used by 10 million developers"), false);
});
