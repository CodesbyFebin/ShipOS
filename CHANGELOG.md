# Changelog

## 2.0.0 (proposed)

- Hosted workspace authentication, roles, tenant isolation and rate limits.
- Durable job recovery and additive SQLite upgrade.
- Real Stripe integration with failed-closed configuration; explicit local demonstration retained.
- Security integration tests, safe evidence fetch and tag-based release workflow.


## Unreleased

### Fixed

- **Root file list could come back empty.** `scrapeTree` reads GitHub's tree page
  and returns nothing when the embedded payload changes shape or the page is
  throttled; an empty root list made every file-based check fail on a repository
  that had the file. `ingest.ts` now falls back to the REST contents API
  (`fetchRootEntries`, one request, no token required) and normalises entries to
  top-level names, because the tree page also lists nested paths such as
  `examples/websocket` that never matched a check looking for `examples`.
- **GitHub's placeholder was stored as the project description.** Repositories
  without a description render "Contribute to <owner>/<repo> development by
  creating an account on GitHub."; the scraper kept it, so `com-meta` reported a
  description on a repository that has none. `cleanDescription`
  (`repo-description.mjs`) rejects the known placeholders and strips the trailing
  star count GitHub appends to `og:description`.

  Measured live across 40 repositories: `CodesbyFebin/ShipOS` moved 95 -> 97 with
  `qa-examples` passing and `com-meta` correctly reporting no description; four
  other repositories re-audited unchanged.

  Test suite: 53 tests, 51 pass. The two failures are environmental —
  `demo-shared.test.mjs` imports a `.ts` file and needs the Node 24 in `.nvmrc`,
  and `production-studio.test.mjs` needs `parse5` installed.

## 1.1.0

- Added GitHub Workbench in the app and a dependency-free local CLI for audits, launch packs, and utilities.
- Added 40 evidence-based checks, 30 repository launch assets, and 30 input/output utilities.
- Added accessible SVG and PNG previews, GIF and MP4 teaser generation, and WebVTT captions.
- Replaced automatic perfect visibility scores with observed measurements and follow-up guidance.
- Added pinned CI, repeatable tests, contributor and disclosure guidance, and issue forms.
- Restored TypeScript build enforcement, removed the build-time web-font dependency, and updated Next.js.
