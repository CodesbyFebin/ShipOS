/**
 * Run ShipOS's own Full Repo Auditor against a local checkout — no GitHub, no
 * network, no database. Useful in CI and when iterating on the rubric.
 *
 *   bun run audit:local .                 # score the current directory
 *   bun run audit:local ../repo strict    # lenient | balanced | strict
 *   bun run audit:local . balanced --json out.json
 *
 * The repo is described from the filesystem exactly as `ingest.ts` would
 * describe it from GitHub, so check results match a live audit — except for
 * GitHub-only metadata (stars, topics, releases), which is passed as empty.
 */
import fs from "node:fs";
import path from "node:path";
import { auditRepo, type AuditScan } from "../src/lib/shipos/repo-audit";
import type { DetectedStack, RepoData, RepoManifest } from "../src/lib/shipos/types";
import type { Strictness } from "../src/lib/shipos/audit-types";

const SKIP = new Set([".git", "node_modules", ".next", "dist", "build", ".turbo", "coverage", "out"]);

const [target = ".", strictnessArg = "balanced", ...rest] = process.argv.slice(2);
const ROOT = path.resolve(target);
const strictness: Strictness =
  strictnessArg === "lenient" || strictnessArg === "strict" ? strictnessArg : "balanced";
const jsonOut = rest[0] === "--json" ? rest[1] : null;

if (!fs.existsSync(ROOT)) {
  console.error(`audit:local — no such path: ${ROOT}`);
  process.exit(1);
}

function walk(dir: string, base = ""): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(entry.name)) continue;
    const rel = base ? `${base}/${entry.name}` : entry.name;
    if (entry.isDirectory()) out.push(...walk(path.join(dir, entry.name), rel));
    else out.push(rel);
  }
  return out;
}

const read = (rel: string): string | null => {
  const p = path.join(ROOT, rel);
  return fs.existsSync(p) && fs.statSync(p).isFile() ? fs.readFileSync(p, "utf8") : null;
};

const allFiles = walk(ROOT);
const rootFiles = fs
  .readdirSync(ROOT, { withFileTypes: true })
  .filter((e) => !SKIP.has(e.name))
  .map((e) => e.name);

const githubFiles = allFiles.filter((f) => f.startsWith(".github/")).map((f) => f.slice(".github/".length));
const ciWorkflows = githubFiles.filter((f) => f.startsWith("workflows/")).map((f) => f.slice("workflows/".length));

const pkgRaw = read("package.json");
const pkg = pkgRaw ? (JSON.parse(pkgRaw) as Record<string, unknown>) : null;

const manifest: RepoManifest | null = pkg
  ? {
      name: (pkg.name as string) ?? null,
      version: (pkg.version as string) ?? null,
      dependencies: (pkg.dependencies as Record<string, string>) ?? {},
      devDependencies: (pkg.devDependencies as Record<string, string>) ?? {},
      scripts: (pkg.scripts as Record<string, string>) ?? {},
      description: (pkg.description as string) ?? null,
      keywords: (pkg.keywords as string[]) ?? [],
      licenseField: (pkg.license as string) ?? null,
      author: typeof pkg.author === "string" ? pkg.author : ((pkg.author as { name?: string })?.name ?? null),
      repository: pkg.repository ? JSON.stringify(pkg.repository) : null,
      bugs: pkg.bugs ? JSON.stringify(pkg.bugs) : null,
      homepage: (pkg.homepage as string) ?? null,
      type: (pkg.type as string) ?? null,
    }
  : null;

const lockfile = ["bun.lock", "bun.lockb", "package-lock.json", "pnpm-lock.yaml", "yarn.lock"].find((f) =>
  rootFiles.includes(f)
);
const detected: DetectedStack = {
  language: rootFiles.includes("tsconfig.json") ? "TypeScript" : "JavaScript",
  languages: [],
  frameworks: [],
  databases: [],
  tools: [],
  packageManager: lockfile?.startsWith("bun") ? "bun" : lockfile === "pnpm-lock.yaml" ? "pnpm" : lockfile === "yarn.lock" ? "yarn" : "npm",
  scripts: manifest?.scripts ?? {},
  dependencies: manifest?.dependencies ?? {},
  devDependencies: manifest?.devDependencies ?? {},
};

const scan: AuditScan = {
  workflowContents: ciWorkflows
    .map((name) => ({ name, content: read(`.github/workflows/${name}`) ?? "" }))
    .filter((w) => w.content.length > 0),
  // The engine probes these from the live repo; the local runner reads them from
  // the tree so a local audit reaches the same verdict as a live one.
  raws: Object.fromEntries(
    (
      [
        ["Dockerfile", read("Dockerfile")],
        ["Dockerfile", read("dockerfile")],
        ["pyproject.toml", read("pyproject.toml")],
        ["Cargo.toml", read("Cargo.toml")],
        ["go.mod", read("go.mod")],
      ] as [string, string | null][]
    ).filter(([, v]) => v)
  ),
};

const repo: RepoData = {
  owner: "local",
  repo: manifest?.name ?? path.basename(ROOT),
  url: `file://${ROOT}`,
  description: manifest?.description ?? "",
  topics: [],
  stars: 0,
  forks: 0,
  watchers: 0,
  openIssues: null,
  license: null,
  defaultBranch: "main",
  createdAt: null,
  pushedAt: null,
  commitCount: null,
  releaseCount: null,
  homepage: manifest?.homepage ?? null,
  commits: [],
  contributors: [],
  rootFiles,
  githubFiles,
  ciWorkflows,
  hasTests: allFiles.some((f) => /\.(test|spec)\.[tj]sx?$/.test(f) || /(^|\/)(tests?|__tests__|e2e)\//.test(f)),
  readme: read("README.md"),
  readmeTruncated: false,
  manifest,
  envExample: null,
  detected,
  source: "web-scrape",
  ingestedAt: new Date().toISOString(),
  offline: false,
  tsconfigRaw: read("tsconfig.json"),
};

const audit = auditRepo(repo, scan, strictness);

const bar = "─".repeat(64);
console.log(`\n${bar}\nShipOS audit · ${repo.repo} · ${strictness}\n${bar}`);
console.log(`score ${audit.score}/100 · grade ${audit.grade} · tier ${audit.tier} · ${audit.percentile}`);
console.log(`${audit.stats.checksPassed}/${audit.stats.checksTotal} checks passed · ${audit.stats.pointsAtStake} points at stake · ~${audit.stats.minutesTotal} min of fixes\n`);

for (const category of audit.categories) {
  console.log(`${category.name.padEnd(14)} ${String(category.score).padStart(5)} / ${category.max}`);
  for (const check of category.checks) {
    if (!check.pass) console.log(`   ✗ ${check.id.padEnd(22)} (${check.weight}) ${check.detail}`);
  }
}

if (audit.fixes.length) {
  console.log(`\n${bar}\nranked fixes\n${bar}`);
  for (const fix of audit.fixes) {
    console.log(`#${String(fix.rank).padStart(2)} +${String(fix.points).padEnd(4)} ${fix.effort.padEnd(8)} ${fix.title}`);
  }
}

console.log(`\nprojected score after all fixes: ${audit.roadmap.at(-1)?.cumulative ?? audit.score}/100\n`);

if (jsonOut) {
  fs.writeFileSync(jsonOut, JSON.stringify(audit, null, 2));
  console.log(`full report written to ${jsonOut}\n`);
}

process.exit(0);
