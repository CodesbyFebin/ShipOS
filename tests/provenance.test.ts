import { describe, expect, it } from "vitest";
import { buildLedger } from "../src/lib/shipos/provenance";
import type { Narrative, RepoData } from "../src/lib/shipos/types";

/**
 * Regression tests for the zero-lies claim verifier.
 *
 * The star branch used to verify any claim containing the word "star" whenever
 * the number was not immediately adjacent to it, so "Has 1,000,000 GitHub stars"
 * on a 2,712-star repo came out VERIFIED. These tests pin the fixed behaviour.
 */
function fixture(overrides: Partial<RepoData> = {}): RepoData {
  return {
    owner: "sindresorhus",
    repo: "slugify",
    url: "https://github.com/sindresorhus/slugify",
    description: "Slugify a string",
    topics: [],
    stars: 2712,
    forks: 120,
    watchers: 120,
    openIssues: 3,
    license: { spdx: "MIT", name: "MIT License" },
    defaultBranch: "main",
    createdAt: "2014-01-01T00:00:00Z",
    pushedAt: "2026-11-03T00:00:00Z",
    commitCount: 214,
    releaseCount: 12,
    homepage: null,
    commits: [],
    contributors: [],
    rootFiles: ["package.json", "readme.md", "license", ".github"],
    githubFiles: ["workflows/ci.yml"],
    ciWorkflows: ["ci.yml"],
    hasTests: true,
    readme: "# slugify\n\nSlugify a string.",
    readmeTruncated: false,
    manifest: {
      name: "slugify",
      version: "1.6.6",
      dependencies: {},
      devDependencies: { ava: "^6.0.0" },
      scripts: { test: "ava" },
    },
    envExample: null,
    detected: {
      language: "JavaScript",
      languages: [{ name: "JavaScript", pct: 100 }],
      frameworks: [],
      databases: [],
      tools: [],
      packageManager: "npm",
      scripts: { test: "ava" },
      dependencies: {},
      devDependencies: { ava: "^6.0.0" },
    },
    source: "github-api",
    ingestedAt: "2026-12-21T00:00:00Z",
    ...overrides,
  };
}

function narrativeWith(claims: string[]): Narrative {
  return {
    tagline: "Slugify a string",
    problem: "",
    solution: "",
    features: [],
    roadmap: [],
    faqs: [],
    keywords: [],
    claims: claims.map((claim) => ({ claim, category: "community" as const, evidenceHint: "" })),
    missing: [],
  };
}

const statusOf = (claim: string, repo = fixture()) => {
  const ledger = buildLedger(repo, narrativeWith([claim]));
  return ledger.claims.find((c) => c.claim === claim)?.status;
};

describe("star claims", () => {
  it("verifies a count the repo actually has", () => {
    expect(statusOf("Has 2712 stars")).toBe("VERIFIED");
  });

  it("verifies a rounded count that understates the real number", () => {
    expect(statusOf("Over 2.7k stars")).toBe("VERIFIED");
  });

  it("rejects a fabricated count even with a word between the number and 'stars'", () => {
    expect(statusOf("Has 1,000,000 GitHub stars")).toBe("REJECTED");
  });

  it("rejects a fabricated count written with a unit suffix", () => {
    expect(statusOf("Has 50k GitHub stars")).toBe("REJECTED");
    expect(statusOf("Has 2m total stars")).toBe("REJECTED");
  });

  it("does not verify a star claim that carries no number", () => {
    expect(statusOf("Popular, with many stars")).toBe("PARTIAL");
  });

  it("reads the count from a sentence that also mentions forks", () => {
    expect(statusOf("Hosted on GitHub with 2712 stars and 120 forks")).toBe("VERIFIED");
  });
});

describe("traction claims", () => {
  it("rejects audience and funding claims outright", () => {
    expect(statusOf("Used by 10 million developers")).toBe("REJECTED");
    expect(statusOf("Raised a $50M Series B")).toBe("REJECTED");
  });
});

describe("ledger summary", () => {
  it("counts every status and never invents a total", () => {
    const ledger = buildLedger(
      fixture(),
      narrativeWith(["Has 2712 stars", "Has 1,000,000 GitHub stars", "Used by 10 million developers"]),
    );
    const s = ledger.summary;
    expect(s.total).toBe(ledger.claims.length);
    expect(s.verified + s.partial + s.rejected).toBe(s.total);
    expect(s.rejected).toBeGreaterThanOrEqual(2);
  });
});
