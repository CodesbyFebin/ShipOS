import { describe, expect, it } from "vitest";
import { DEFAULT_STRICTNESS, gradeFor, percentileFor, repoTier } from "../src/lib/shipos/audit-types";

describe("gradeFor", () => {
  it("maps each band to its letter", () => {
    expect(gradeFor(100)).toBe("S");
    expect(gradeFor(95)).toBe("S");
    expect(gradeFor(94)).toBe("A");
    expect(gradeFor(85)).toBe("A");
    expect(gradeFor(84)).toBe("B");
    expect(gradeFor(70)).toBe("B");
    expect(gradeFor(69)).toBe("C");
    expect(gradeFor(50)).toBe("C");
    expect(gradeFor(49)).toBe("D");
    expect(gradeFor(35)).toBe("D");
    expect(gradeFor(34)).toBe("F");
    expect(gradeFor(0)).toBe("F");
  });
});

describe("repoTier", () => {
  it("maps each band to its tier", () => {
    expect(repoTier(95)).toBe("Platinum");
    expect(repoTier(85)).toBe("Gold");
    expect(repoTier(70)).toBe("Silver");
    expect(repoTier(50)).toBe("Bronze");
    expect(repoTier(49)).toBe("Needs Work");
  });
});

describe("percentileFor", () => {
  it("returns a human band and never an empty string", () => {
    for (const score of [0, 25, 49, 50, 60, 70, 80, 85, 90, 95, 100]) {
      expect(percentileFor(score).length).toBeGreaterThan(0);
    }
    expect(percentileFor(100)).toBe("Top 1%");
    expect(percentileFor(10)).toBe("Below average");
  });
});

describe("DEFAULT_STRICTNESS", () => {
  it("is balanced", () => {
    expect(DEFAULT_STRICTNESS).toBe("balanced");
  });
});
