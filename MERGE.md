# ShipOS v1.1.0 + the fixes that are only on GitHub

`main` on GitHub is at `fd7ce9d` — v1.0.0, 256 files, five commits of fixes.
The v1.1.0 tree you sent is 330 files and diverged: it adds 89 files and drops
15 that are on `main`.

Pushing v1.1.0 as-is would silently undo:

| Lost on push | Why it matters |
| --- | --- |
| `src/lib/shipos/provenance.ts` star fix | fabricated star counts verify again |
| `src/lib/shipos/scrape.ts` + `ingest.ts` commit-count fix | large repos report "70+ commits" |
| `tests/provenance.test.ts`, `offline-audit.test.ts`, `audit-types.test.ts`, `ingest-links.test.ts`, `vitest.config.ts` | v1.1.0 moved to `node --test` and dropped the vitest suite |
| `.github/workflows/coverage.yml`, `codecov.yml` | no coverage pipeline |
| `db/.gitkeep` | `bun run db:push` fails on a fresh clone (no `db/` dir) |
| `.github/ISSUE_TEMPLATE/config.yml` | blank issues re-enabled |
| `scripts/audit-local.ts` | no headless auditor runner |
| `docs/ARCHITECTURE.md` | architecture doc |

Two of those were already superseded by v1.1.0 and are **not** re-added here:
`docker-compose.yml` → `compose.yml`, `docker-entrypoint.sh` →
`scripts/start-container.sh`, and the vitest suite → `tests/*.test.mjs`.

## What this tree is

v1.1.0, plus:

- the two engine fixes, ported to v1.1.0's refactored `scrape.ts` and to its
  `node --test` harness (`claim-stars.mjs`, `link-header.mjs` + 8 tests)
- `db/.gitkeep`, `.github/ISSUE_TEMPLATE/config.yml`, `scripts/audit-local.ts`

## Checked

- `node --test tests/*.test.mjs` — 49 tests, 47 pass. The two failures are
  environmental: `demo-shared.test.mjs` imports a `.ts` file (needs the Node 24
  in `.nvmrc`; this sandbox has Node 20) and one test wants `parse5`, which is
  not installed here.
- The repo's own auditor scores this tree **95/100, grade S, 48/50 checks** —
  the same two open items as `main`: `com-meta` (needs a description and topics
  on GitHub) and `sec-docker-nonroot` (the auditor's Dockerfile bug).

## Not done

- `codecov.yml` and the coverage workflow were not restored: v1.1.0's test
  command is `node --test`, and a coverage pipeline for it needs `c8` wiring
  that I did not want to invent.
- `docs/ARCHITECTURE.md` was not restored: it describes the v1.0.0 layout and
  v1.1.0 has grown `evidence-engine/`, `production/`, `workbench`.
- `tsc --noEmit` against v1.1.0's dependency tree — not installed here.

## To publish

```bash
git clone https://github.com/CodesbyFebin/ShipOS.git
# copy this tree over the clone, keeping .git
git add -A && git commit -m "ShipOS v1.1.0, keeping the star-verification and commit-count fixes"
git push origin main
```

CI will still fail at `actions/checkout`: the repository is in Git's SHA-256
object format and GitHub's runners ship a SHA-1 git. Recreate it as SHA-1 and
the same workflows pass untouched.

## 2.0 review update

The workflows now initialize Git with the object format matching the checked-out
revision. No repository recreation or history rewrite is necessary for the
proposed workaround. Hosted Actions compatibility must still be confirmed by CI.
