# Changelog

All notable changes to ShipOS are documented here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- CI on GitHub Actions: lint, test and build on Node 20 and 22 for every push
  and pull request, with a bun install cache and an explicit `permissions` block.
- `CodeQL` scanning (javascript-typescript, `security-and-quality` queries) on
  push, PR and a weekly schedule.
- Coverage pipeline (Vitest → Codecov) plus `codecov.yml` thresholds.
- Dependabot for npm and GitHub Actions, grouped by dependency type.
- Release workflow: pushing a `v*` tag verifies the build and cuts a GitHub
  Release with generated notes.
- Community files: issue templates (bug / feature), PR template, CODEOWNERS,
  FUNDING, CONTRIBUTING, CODE_OF_CONDUCT, SECURITY policy.
- `docs/ARCHITECTURE.md`, `.editorconfig`, `.nvmrc`, `Dockerfile`,
  `.dockerignore`, `docker-compose.yml`.
- Vitest test suite (`tests/`) and `bun run audit:local <path>` — a headless
  runner for the Full Repo Auditor over a local checkout.

### Fixed

- **Commit count was missing for large repositories.** The repository overview
  page does not always expose a commit count (hono returned null), so any
  "N+ commits" claim fell back to the sampled 70-commit list and understated the
  repository by two orders of magnitude. `fetchCommitCount` in `scrape.ts` now
  asks the REST commits endpoint and reads the exact total from the `Link`
  header's last page (per_page=1), with or without a token. hono: null → 3,071,
  matching GitHub. Covered by `tests/ingest-links.test.ts`.

- **Claim verifier trusted unparseable star counts.** `parseStarCount` in
  `provenance.ts` now reads a number with up to two words between it and
  "stars" ("1,000,000 GitHub stars", "2.7k total stars"), understands `k` and
  `m`, and rejects a count the repo does not have. Previously any claim
  containing the word "star" whose number was not immediately adjacent to it
  fell through to an unconditional `VERIFIED`, so "Has 1,000,000 GitHub stars"
  passed on a 2,712-star repo. A star claim with no number at all is now
  `PARTIAL`, not `VERIFIED`. Covered by `tests/provenance.test.ts`.

### Changed

- `package.json` metadata completed: `keywords`, `license`, `author`,
  `engines`; added `test`, `test:coverage` and `audit:local` scripts.
- README: badge row, table of contents, troubleshooting/FAQ section, and links
  to the contributing guide and `docs/`.
- `.gitignore` no longer ignores `/tests`, so the suite is versioned.

### Removed

- `dbg3.ts`, a leftover debug script that imported a symbol (`RUBRIC_TEST`)
  which does not exist in `src/lib/shipos/repo-audit.ts`.

## [1.1.0] - 2026-11-09

### Added

- Model Radar: the 100-model free/open Hugging Face landscape as of Nov 2026 —
  a new dashboard tab over `src/lib/shipos/hf-models.ts` and `hf-bundle.ts`.

## [1.0.0] - 2026-11-08

### Added

- First published release: the nine modes (Full Package, Full Repo Auditor,
  Optimization Engine, Demo Maker, README Upgrader, Video Studio, Render Cloud,
  Competitor Radar, PRO), the 50-check deterministic audit engine, the
  SEO/AEO/GEO 54-point pack, the 5-minute demo film builder, and the Prisma +
  SQLite job store.
