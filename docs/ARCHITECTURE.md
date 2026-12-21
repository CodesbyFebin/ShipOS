# Architecture

A five-minute tour of how ShipOS is put together, for anyone changing it.

## The shape of the thing

ShipOS is one Next.js App Router application. Everything interesting is a pure,
deterministic function in `src/lib/shipos/`; the HTTP routes and React
components are thin shells around those functions.

```
browser ──► src/app/page.tsx (mode rail, 9 modes)
                │  POST /api/<engine>
                ▼
        route handler ──► job row in SQLite (Prisma) ──► engine in src/lib/shipos
                │                                            │
                └── { ok, id }  ◄── fire and forget          └── artifacts JSON
                GET /api/<engine>/[id] ──► status · stage · result
```

Jobs are fire-and-forget: the POST returns `{ ok, id }` immediately, the work
continues in the route handler, and the client polls the matching `GET /[id]`.
Every job row carries a `status` (`processing` | `ready` | `error`) and a
`stage` (`queued` → `ingesting` → `verifying` → `generating` → `scoring` →
`done`) so the UI can show progress without websockets.

## Layers

| Layer | Path | Rule |
| --- | --- | --- |
| Engines | `src/lib/shipos/*` | Pure functions. No React, no `fetch` except in `ingest.ts` / `scrape.ts`. |
| HTTP | `src/app/api/*/route.ts` | Parse, validate, persist, delegate. No business logic. |
| Modes (UI) | `src/components/shipos/*` | One folder per mode; state via zustand + react-query. |
| Design kit | `src/ui/*` | Material-3-flavoured primitives, dark first. No feature logic. |
| Data | `prisma/schema.prisma` | 12 models; SQLite by default. |

## The engines

| Module | Responsibility |
| --- | --- |
| `ingest.ts` / `scrape.ts` | Fetch a repo: GitHub API first, HTML scrape fallback, retry with exponential backoff, snapshot fallback from the database. Real 404s are never masked. |
| `types.ts` | The shared contract — `RepoData` is what every engine reads. |
| `repo-audit.ts` | The 50-check, 100-point rubric (Docs 25 · Code Quality 25 · Security 20 · DevOps 15 · Community 15). Pure: `auditRepo(repo, scan, strictness)`. |
| `offline-audit.ts` | "Paste a file list" mode: builds a synthetic `RepoData` from paths and README text, zero network. |
| `fixes.ts` | `FIX_BUILDERS`: one builder per fix id, each returning complete files (`path`, `content`, `language`). Adding a check without a fix is a bug. |
| `audit-types.ts` | Grades, tiers, percentiles, strictness labels, the fix/roadmap contracts. |
| `optimizer.ts` | SEO / AEO / GEO scoring plus the 54-point pack (LLM with deterministic fallback). |
| `demo-engine.ts` / `story-engine.ts` | The `VideoScript` scene schema and the 10-act demo film builder. |
| `cinema-canvas.ts` / `render-worker.ts` | Path A (browser canvas + `MediaRecorder`) and Path B (4K render cloud). |
| `hf-models.ts` / `hf-bundle.ts` | Model Radar data and the bundle export. |
| `scoring.ts` / `provenance.ts` | Package scores and the claim ledger (verified / partial / rejected). |
| `pro-store.ts` | PRO state, API keys, team seats, GPU quota ledger. |

## The audit rubric, concretely

`repo-audit.ts` holds a `RUBRIC` array of five categories, each with checks that
carry an integer or half-point weight. `auditRepo` runs every check's `test`,
sums the weights that pass, rounds to a whole number, then groups failed checks
by their `fixId` and asks `fixes.ts` for ready-to-apply files. Fixes are ranked
by points, then priority, then title; the roadmap shows the cumulative score
after each one.

Strictness (`lenient` / `balanced` / `strict`) changes three thresholds — README
word count, tolerated missing manifest fields, and required badge rows — never
the rubric itself.

## Data model

12 Prisma models in `prisma/schema.prisma`: `ShipProject`, `UpgradeJob`,
`AuditJob`, `OptimizeJob`, `DemoJob`, `RenderJob`, `GpuQuota`, `ProState`,
`ApiKey`, `TeamMember`, `ScheduledAudit`, `Feedback`. Each engine persists its
own job row with a JSON payload, so the UI can replay any past run and the
offline auditor can store results in the same history table.

## Design decisions worth knowing

- **Deterministic first.** Every LLM-powered step has a template fallback, so
  the app never shows a dead end and tests never need a network.
- **Zero lies.** Generated claims are cross-checked against captured repo facts;
  only `VERIFIED` claims reach an artifact, and the ledger keeps the rejects.
- **One contract.** `RepoData` is the single input shape, which is why the same
  auditor can score a live repo, a snapshot, or a pasted file list.
- **No build-time network.** Nothing in `src/lib` fetches at import time.

## Local checks

```bash
bun run lint
bun run test
bun run audit:local .        # run the auditor against this checkout
```

## More docs

- [README](../README.md) — quickstart and the nine modes
- [CONTRIBUTING](../CONTRIBUTING.md) — how to ship a change
- [SECURITY](../SECURITY.md) — how to report a vulnerability
