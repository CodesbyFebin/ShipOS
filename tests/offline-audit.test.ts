import { describe, expect, it } from "vitest";
import { auditFromFiles, parseFileList } from "../src/lib/shipos/offline-audit";

describe("parseFileList", () => {
  it("splits on newlines, commas and semicolons", () => {
    expect(parseFileList("package.json\nREADME.md,src/a.ts;src/b.ts")).toEqual([
      "package.json",
      "README.md",
      "src/a.ts",
      "src/b.ts",
    ]);
  });

  it("normalises leading ./ and slashes, and de-duplicates", () => {
    expect(parseFileList("./src/a.ts\n/src/a.ts\nsrc\\a.ts")).toEqual(["src/a.ts"]);
  });

  it("drops blank lines, comments and absolute URLs", () => {
    expect(parseFileList("\n# a comment\nhttps://github.com/x/y\npackage.json\n")).toEqual(["package.json"]);
  });

  it("returns an empty list for empty input", () => {
    expect(parseFileList("   \n\n")).toEqual([]);
  });
});

describe("auditFromFiles", () => {
  const files = [
    "package.json",
    "bun.lock",
    "tsconfig.json",
    "README.md",
    "LICENSE",
    ".gitignore",
    ".env.example",
    "eslint.config.mjs",
    "vitest.config.ts",
    "tests/a.test.ts",
    ".github/workflows/ci.yml",
    ".github/dependabot.yml",
    "SECURITY.md",
    "CONTRIBUTING.md",
    "CHANGELOG.md",
    "CODE_OF_CONDUCT.md",
    "docs/ARCHITECTURE.md",
    "Dockerfile",
    ".dockerignore",
    "docker-compose.yml",
    ".editorconfig",
    ".nvmrc",
    "codecov.yml",
    ".github/CODEOWNERS",
    ".github/pull_request_template.md",
    ".github/ISSUE_TEMPLATE/bug_report.yml",
    ".github/FUNDING.yml",
  ];

  it("always returns five weighted categories that sum to 100", () => {
    const audit = auditFromFiles({ name: "demo", files });
    expect(audit.categories).toHaveLength(5);
    const max = audit.categories.reduce((s, c) => s + c.max, 0);
    expect(max).toBe(100);
  });

  it("scores a well-provisioned repo above a bare one", () => {
    const bare = auditFromFiles({ name: "bare", files: ["package.json"] });
    const rich = auditFromFiles({ name: "rich", files });
    expect(rich.score).toBeGreaterThan(bare.score);
    expect(rich.score).toBeGreaterThanOrEqual(0);
    expect(rich.score).toBeLessThanOrEqual(100);
  });

  it("keeps the roadmap cumulative and non-decreasing", () => {
    const audit = auditFromFiles({ name: "demo", files });
    let last = audit.score;
    for (const step of audit.roadmap) {
      expect(step.cumulative).toBeGreaterThanOrEqual(last);
      expect(step.cumulative).toBeLessThanOrEqual(100);
      last = step.cumulative;
    }
    expect(audit.fixes.map((f) => f.rank)).toEqual(audit.fixes.map((_, i) => i + 1));
  });

  it("every failed check has a fix that covers it", () => {
    const audit = auditFromFiles({ name: "demo", files: ["package.json"] });
    const failed = audit.categories.flatMap((c) => c.checks.filter((k) => !k.pass));
    const covered = new Set(audit.fixes.flatMap((f) => f.checkIds));
    for (const check of failed) {
      expect(covered.has(check.id)).toBe(true);
    }
  });
});
