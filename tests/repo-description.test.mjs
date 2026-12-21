import assert from "node:assert/strict";
import test from "node:test";
import { cleanDescription } from "../src/lib/shipos/repo-description.mjs";

test("keeps a real description", () => {
  assert.equal(
    cleanDescription("Flash. Root. Repair. Mirror. All-in-one — built for power users."),
    "Flash. Root. Repair. Mirror. All-in-one — built for power users.",
  );
});

test("drops GitHub's placeholder for a repository with no description", () => {
  assert.equal(cleanDescription("Contribute to CodesbyFebin/ShipOS development by creating an account on GitHub."), "");
  assert.equal(cleanDescription("GitHub is where people build software. More than 100 million people use GitHub."), "");
  assert.equal(cleanDescription("No description provided."), "");
  assert.equal(cleanDescription(""), "");
  assert.equal(cleanDescription(null), "");
});

test("strips the trailing star count GitHub appends to og:description", () => {
  assert.equal(cleanDescription("Slugify a string - 2,712 stars"), "Slugify a string");
  assert.equal(cleanDescription("Web framework built on Web Standards - 33511 stars and 1632 forks"), "Web framework built on Web Standards");
});

test("collapses whitespace but keeps the words", () => {
  assert.equal(cleanDescription("  Fast   web   framework  "), "Fast web framework");
});
