# ShipOS — The Universal Submission Engine

Audit a GitHub repository, build a launch kit from evidence, and plan a demo you can record.

![ShipOS terminal walkthrough showing a local audit, a version bump, and the Workbench utility count](docs/media/workbench-demo.gif)

[Download](https://github.com/CodesbyFebin/ShipOS/releases/latest) · [Live Workbench](https://codesbyfebin.github.io/ShipOS/) · [Quick start](#quick-start) · [100+ features](docs/feature-index.md) · [50+ README widgets](docs/readme-widgets.md) · [Three-minute recording guide](docs/demo-recording.md) · [Static banner](docs/media/shipos-readme-banner.png) · [Branding kit](assets/branding/dimension-specs.md)

[![CI](https://github.com/CodesbyFebin/ShipOS/actions/workflows/ci.yml/badge.svg)](https://github.com/CodesbyFebin/ShipOS/actions/workflows/ci.yml)
[![Stars](https://img.shields.io/github/stars/CodesbyFebin/ShipOS?style=flat-square)](https://github.com/CodesbyFebin/ShipOS/stargazers)
[![Forks](https://img.shields.io/github/forks/CodesbyFebin/ShipOS?style=flat-square)](https://github.com/CodesbyFebin/ShipOS/forks)
[![License](https://img.shields.io/github/license/CodesbyFebin/ShipOS?style=flat-square)](https://github.com/CodesbyFebin/ShipOS/blob/main/LICENSE)
[![Release](https://img.shields.io/github/v/release/CodesbyFebin/ShipOS?style=flat-square)](https://github.com/CodesbyFebin/ShipOS/releases)
[![Tag](https://img.shields.io/github/v/tag/CodesbyFebin/ShipOS?style=flat-square)](https://github.com/CodesbyFebin/ShipOS/tags)
[![Repo size](https://img.shields.io/github/repo-size/CodesbyFebin/ShipOS?style=flat-square)](https://github.com/CodesbyFebin/ShipOS)
[![Top language](https://img.shields.io/github/languages/top/CodesbyFebin/ShipOS?style=flat-square)](https://github.com/CodesbyFebin/ShipOS)
[![Contributors](https://img.shields.io/github/contributors/CodesbyFebin/ShipOS?style=flat-square)](https://github.com/CodesbyFebin/ShipOS/graphs/contributors)
[![Issues](https://img.shields.io/github/issues/CodesbyFebin/ShipOS?style=flat-square)](https://github.com/CodesbyFebin/ShipOS/issues)
[![Pull requests](https://img.shields.io/github/issues-pr/CodesbyFebin/ShipOS?style=flat-square)](https://github.com/CodesbyFebin/ShipOS/pulls)
[![Last commit](https://img.shields.io/github/last-commit/CodesbyFebin/ShipOS?style=flat-square)](https://github.com/CodesbyFebin/ShipOS/commits/main/)
[![Watchers](https://img.shields.io/github/watchers/CodesbyFebin/ShipOS?style=flat-square)](https://github.com/CodesbyFebin/ShipOS/watchers)
[![Languages](https://img.shields.io/github/languages/count/CodesbyFebin/ShipOS?style=flat-square)](https://github.com/CodesbyFebin/ShipOS)
[![Built with TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white&style=flat-square)](https://github.com/CodesbyFebin/ShipOS/blob/main/tsconfig.json)

## ShipOS workspace

The Ardia Nova–inspired workspace groups repository, production, and discovery workflows in a sidebar. Paste a GitHub URL into the address bar to open Launch Kit with the repository filled in. Use Ctrl+K or Command+K to find a workflow, and open the inspector for the active workflow and package status.

## Overview

ShipOS helps developers turn a GitHub repository into a launch or submission kit. It audits repository evidence, drafts a README and optimization assets, and prepares demo material. The full package records whether claims are verified, partial, or rejected. The [Proof Ledger](#proof-ledger) links this README's main capability claims to source files.

### The problem

Preparing a project for launch means turning repository details into clear documentation, proof, and media. That work is easy to repeat across tools, and unsupported claims can make their way into the final package.

### The solution

Start with a repository URL for the live engines or run GitHub Workbench on local evidence. ShipOS puts repository auditing, launch assets, developer utilities, and demo production in one workspace.

## Contents

- [Features and modes](#features-and-modes)
- [Quick start](#quick-start), [environment variables](#environment-variables), and [troubleshooting](#troubleshooting)
- [Architecture](#architecture), [project structure](#project-structure), and [tech stack](#tech-stack)
- [Available scripts](#available-scripts) and [API examples](#api-examples)
- [Testing and continuous integration](#testing-and-continuous-integration), [deployment](#deployment), and [security](#security)
- [Repository audit](#repository-audit), [proof ledger](#proof-ledger), and [roadmap](#roadmap)
- [FAQ](#faq), [support](#support-and-community), and [contributing](#contributing)
- [Changelog](#changelog), [acknowledgments](#acknowledgments), [star history](#star-history), and [license](#license)

## Features and modes

| Mode | What it does | Implementation |
| --- | --- | --- |
| **GitHub Workbench** | 40 evidence checks, 30 launch assets, and 30 runnable utilities. Exports a profile README, banner previews, and launch files. The local CLI produces GIF, MP4, and WebVTT media. | [Workbench guide](docs/workbench.md) |
| **Production Studio** | Build a timed storyboard, record and edit footage, export film and design assets, check page HTML, and prepare release drafts. The workspace includes individual entries for all ten companion projects. | [Production Studio and companions](docs/production-studio.md) |
| **Full Package** | Creates a README, demo script and storyboard, pitch deck, project report, viva prep, compliance checklist, claim ledger, and export bundle. Includes SEO and repo health scores. | [Pipeline](src/lib/shipos/pipeline.ts) |
| **Full Repo Auditor** | Runs 50 deterministic checks, assigns an S–F grade, and returns ranked fixes with code. Categories are docs (25 points), code quality (25), security (20), DevOps (15), and community (15). Supports strictness levels and a zero-network file-list scan. | [Audit rules](src/lib/shipos/repo-audit.ts) |
| **Optimization Engine** | Measures SEO, AEO, and GEO signals on a 0–100 scale. Its 54-point review pack includes description, topics, `agents.txt`, `llms.txt`, FAQ, JSON-LD, AI crawler guidance, and launch copy. Apply changes and rerun to measure results. | [Optimizer](src/lib/shipos/optimizer.ts) |
| **Demo Maker** | Creates a 10-act film plan for 60, 150, 180, or 300 seconds, with a brief, captions, and a scene editor. Uses an LLM-written voiceover script when available, with a deterministic fallback. Exports browser video and caption files or hands off to Render Cloud. | [Demo engine](src/lib/shipos/demo-engine.ts) |
| **README Upgrader** | Audits a README across eight categories, produces an upgraded draft, and reports its score under the README rubric. | [Upgrader](src/lib/shipos/upgrader.ts) |
| **Video Studio (Path A)** | Plays an editable cinematic scene schema on a canvas and exports WebM or MP4, depending on browser support. Keep the tab visible during export. | [Video Studio](src/components/shipos/studio/video-studio.tsx) |
| **Render Cloud (Path B)** | Models a 4K workflow and its 300 GPU-second daily budget. Exports a Hugging Face Space bundle for GPU-assisted voiceover, banners, and captions, with Remotion and FFmpeg render steps. The app tracks progress through a time-based job simulation. | [Render worker](src/lib/shipos/render-worker.ts) · [Deployment bundle](src/lib/shipos/hf-bundle.ts) |
| **Competitor Radar** | Bundled November 8 snapshot of 15 repo-to-video tools, five categories, an 11-capability matrix, four patterns, and six roadmap opportunities. | [Competitor data](src/lib/shipos/competitors.ts) |
| **Model Radar** | Browsable bundled catalog of open and free model options, with capability filters. | [Model data](src/lib/shipos/hf-models.ts) |
| **PRO** | Demo tier for the 4K render flow, audit schedule records, team seats, and API-key management for `/api/v1/audit`. | [PRO API](src/app/api/pro/route.ts) · [Public audit API](src/app/api/v1/audit/route.ts) |
| **Evidence engine (P0)** | Builds an Engineering Index quality profile (proposed weights, no silent points), GitHub security and workflow intelligence, and acceptance gates G0, G6, and G7. Untested gates stay `NOT_VERIFIED`. | [Evidence engine](src/lib/shipos/evidence-engine/) · [CLI](scripts/evidence.mjs) · [API](src/app/api/v1/evidence/route.ts) |

### Publishing media

See the [terminal GIF source](docs/media/workbench-demo.tape), [static banner](docs/media/shipos-readme-banner.png), [nine-second teaser](docs/media/repo-teaser.mp4), and [teaser captions](docs/media/repo-teaser.vtt). The three-minute [Recordly production guide](docs/demo-recording.md) includes the shot list, narration, and export settings.

## Repository launch kit

Open [`/repo-kit`](http://localhost:3000/repo-kit) on the running app and paste a public GitHub repository. The launch kit uses GitHub metadata, the recursive tree, and selected public source files to produce README, demo plans, marketing, slides, and YouTube copy. The spec shows the files behind each inferred command. Demo plans offer 60, 90, and 180 seconds. Use the [recording guide](docs/demo-recording.md) to turn a plan into a captured video. The kit previews and downloads drafts for review before publication.

## Quick start

[Open the hosted Workbench](https://codesbyfebin.github.io/ShipOS/) for browser audits, launch kits, utilities, and media. The local setup below runs the full Next.js app and its server-backed modes.

Use Git, Node.js 24, and Bun 1.3.4, matching [CI](.github/workflows/ci.yml). The CLI media commands also require FFmpeg with librsvg and libx264.

```bash
git clone https://github.com/CodesbyFebin/ShipOS.git
cd ShipOS

bun install --frozen-lockfile
cp .env.example .env
mkdir -p prisma/db && touch prisma/db/custom.db
bun run db:push
bun run dev
```

Open <http://localhost:3000> and select **GitHub Workbench**. To use it from the terminal, run `node scripts/workbench.mjs --help` or `bun run workbench --help`.

### Usage examples

```bash
# Audit a local checkout, then generate a launch pack for review.
node scripts/workbench.mjs audit .
node scripts/workbench.mjs pack --repo CodesbyFebin/ShipOS --against . --out ./local-launch-pack

# Try one of the 30 utilities.
node scripts/workbench.mjs tool semver-bump --input "1.1.0 minor"
# 1.2.0
```

See the [Workbench guide](docs/workbench.md) for evidence inputs, score calculation, exports, and media commands.

## Environment variables

| Variable | Use | Required |
| --- | --- | --- |
| `DATABASE_URL` | Prisma SQLite database. The sample value is `file:./db/custom.db`. Use an absolute SQLite path for standalone deployment. | For the server |
| `GITHUB_TOKEN` | Optional public-repository enhancement in explicit local demo only. Hosted ingestion does not use a shared privileged token. | No |
| `SHIPOS_LOCAL_DEMO` | Set to `1` only for a loopback-only local installation. Never expose this mode publicly. | Local demo |
| `SHIPOS_WORKSPACES`, `SHIPOS_PUBLIC_ORIGIN` | Operator-managed authenticated workspace configuration and HTTPS origin. | Hosted server |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_MONTHLY`, `STRIPE_PRICE_LIFETIME`, `STRIPE_PRICE_TEAM` | Actual Stripe Checkout, webhook and plan configuration. Billing is disabled unless configured. | Paid hosted plans |
| `SHIPOS_EVIDENCE_ORIGINS` | Exact HTTPS allowlist for server-side live evidence fetches (GitHub is approved by default). | Optional |
| `SHIPOS_EVIDENCE_HMAC_KEY` | Optional HMAC key used to sign evidence receipts. Receipts still include a content hash when this is unset. | No |

### Troubleshooting

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| `command not found: bun` | Bun is unavailable | Install the CI-pinned version and rerun setup. |
| Install returns `EACCES` | A global install needs elevated privileges | Run the project scripts with a user-local Bun installation. |
| Startup reports a missing variable or SQLite file | Local configuration or database setup is incomplete | Copy `.env.example`, create the default SQLite path, and run `bun run db:push`. |
| CI fails while the local run passes | Runtime or dependency drift | Match the [CI versions and commands](.github/workflows/ci.yml) and use a frozen install. |
| Port 3000 is in use | Another process is listening | Stop that process or run `bunx next dev -p 3001`. |

## Architecture

```mermaid
flowchart TD
  UI["React / Next.js app"] --> API["Job APIs"]
  UI --> Local["Offline Workbench"]
  API --> Ingest["GitHub ingestion"]
  Ingest --> Audit["Audit and claim verification"]
  Audit --> Pack["Launch artifacts"]
  Audit --> Demo["Demo schema"]
  Demo --> Render["WebM or render bundle"]
  API --> ORM["Prisma / SQLite"]
```

Live ingestion retries transient failures with exponential backoff. When ingestion fails and a previous snapshot is available, ShipOS labels that evidence as a snapshot. A GitHub 404 is returned as a repository error. The full package uses the resulting evidence to build its claim ledger and exports.

The audits run deterministically. LLM-assisted demo scripts and the optimization pack can fall back to templates when the LLM is unavailable.

### Design notes

- **TypeScript-first.** Use the shared contracts and let the type checker catch interface drift.
- **Locked dependencies.** Use the committed Bun lockfile for repeatable installs.
- **Typed storage.** Use the [Prisma schema](prisma/schema.prisma) for data-model changes and document how to apply them.
- **Tests and CI.** Use the regression tests and workflow when changing behavior or diagnosing a build.

## Project structure

| Path | Role |
| --- | --- |
| [`src/app/`](src/app/) | App Router pages and API routes for shipping, projects, audit, optimization, demos, render jobs, upgrades, PRO, schedules, teams, API keys, and feedback. |
| [`src/lib/shipos/`](src/lib/shipos/) | Repository ingestion, scoring, fixes, generators, provenance, optimizer, demo engines, render worker, and radar catalogs. |
| [`src/lib/shipos/workbench/`](src/lib/shipos/workbench/) | Evidence checks, launch pack, and utilities shared by the app and CLI. |
| [`src/components/shipos/`](src/components/shipos/) · [`src/ui/`](src/ui/) | Mode interfaces and the dark-first Material 3-inspired component kit. |
| [`prisma/`](prisma/) · [`scripts/`](scripts/) · [`tests/`](tests/) | SQLite schema, CLI, and regression tests. |
| [`docs/`](docs/) · [`public/`](public/) · [`examples/websocket/`](examples/websocket/) · [`mini-services/`](mini-services/) | Guides, media, static assets, a WebSocket example, and a reserved service directory. |
| [`Caddyfile`](Caddyfile) · [`package.json`](package.json) · [`bun.lock`](bun.lock) | Reverse-proxy example, package manifest, and dependency lockfile. |

## Tech stack

| Area | Technology |
| --- | --- |
| Application | Next.js 16.4.6 App Router, React 19, TypeScript 5, and JavaScript |
| UI and client state | Tailwind CSS 4, Radix UI, TanStack Query, Framer Motion, and the local component kit |
| Data and validation | Prisma 6, SQLite, and Zod 4 |
| Development and CI | Node.js 24, Bun 1.3.4, ESLint, Node test runner, and GitHub Actions |
| Media and exports | Canvas, MediaRecorder, JSZip, FFmpeg, and the Remotion-based render bundle |

## Available scripts

Run each script as `bun run <script>`. See [package.json](package.json) for its exact definition.

| Script | Command or purpose |
| --- | --- |
| `dev` | `next dev -p 3000` |
| `build` | Runs `next build` and copies static assets into the standalone bundle. |
| `start` | `node .next/standalone/server.js` |
| `test` | `node --test tests/*.test.mjs` |
| `test:coverage` | Runs the regression tests and reports coverage for the shared Workbench modules. |
| `audit` | Runs Bun’s dependency audit for high and critical advisories. |
| `typecheck` | `tsc --noEmit` |
| `lint` | `eslint .` |
| `lint:workbench` | ESLint for the Workbench UI, shared modules, and CLI scripts. |
| `db:push` | `prisma db push` |
| `db:generate` | `prisma generate` |
| `db:migrate` | `prisma migrate dev` |
| `db:reset` | `prisma migrate reset`. This resets the configured database. |
| `workbench` | `node scripts/workbench.mjs` |
| `evidence` | `node scripts/evidence.mjs` |

## API examples

```bash
# Full package
curl -X POST http://localhost:3000/api/ship \
  -H 'content-type: application/json' \
  -d '{"repoUrl":"https://github.com/honojs/hono","preset":"meta-hackathon"}'

# Full repo audit
curl -X POST http://localhost:3000/api/audit \
  -H 'content-type: application/json' \
  -d '{"repoUrl":"https://github.com/honojs/hono","strictness":"balanced"}'

# Five-minute demo film
curl -X POST http://localhost:3000/api/demo \
  -H 'content-type: application/json' \
  -d '{"repoUrl":"https://github.com/honojs/hono","targetSeconds":300,"style":"launch"}'

# Optimization pack
curl -X POST http://localhost:3000/api/optimize \
  -H 'content-type: application/json' \
  -d '{"repoUrl":"https://github.com/honojs/hono"}'

# Evidence engine (quality profile, optional URL fetches, artifact hashes, receipt)
curl -X POST http://localhost:3000/api/v1/evidence \
  -H 'content-type: application/json' \
  -d '{"action":"profile","snapshot":{"files":{"README.md":"# Example"}}}'
```

Evaluate a local checkout with `node scripts/evidence.mjs suite --root .`. Gate G0 also accepts `--repo-url` and `--live-url`. Artifact verification is `node scripts/evidence.mjs g6 --sums SHA256SUMS --dir ./dist`.

Job creation returns `{ ok, id }`. Poll `GET /api/projects/:id` for a full package. For the other examples, poll `GET /api/audit/:id`, `GET /api/demo/:id`, or `GET /api/optimize/:id` and read `status` and `stage`. Download a finished full package at `GET /api/projects/:id/export`.

Hosted API calls use HTTP Basic over HTTPS; the operator provisions the account and secure random credential. In the explicit loopback-only demo, the same endpoints can be used locally without credentials. `/api/v1/audit` accepts `x-api-key: skos_...`; hosted key administration requires OWNER/ADMIN, and creation/use requires verified TEAM.

```bash
# In your authenticated hosted deployment (curl prompts for the credential):
curl --user owner https://shipos.example.com/api/apikeys
curl --user owner -X POST https://shipos.example.com/api/apikeys \
  -H 'content-type: application/json' -d '{"label":"ci-bot"}'
```

Back up the database before upgrading. The packaged/container startup migrates older SQLite files additively; `bun run db:push` is available for local development. Old shared records and keys stay in the local-only namespace. See [the deployment and remediation guide](docs/SHIPOS-2-REMEDIATION.md).

## Testing and continuous integration

```bash
bun run test:coverage
bun run lint:workbench
bun run typecheck
bun run build
bun run test:integration
bun run audit
```

The [Repository checks workflow](.github/workflows/ci.yml) runs on pushes and pull requests and supports manual runs. It installs locked dependencies, generates the Prisma client, tests and lints Workbench, checks types, and builds the standalone app on Node.js 22 and 24. A container smoke test exercises a fresh SQLite volume. The dependency audit is a separate command and can report advisories even when the build passes. See [current runs](https://github.com/CodesbyFebin/ShipOS/actions/workflows/ci.yml) and the [release review](docs/release-review.md) for the original verification and lint scope.

## Deployment

Run `bun run build && bun run start` for the standalone Node.js build. Set the same absolute `DATABASE_URL` during schema setup and at runtime, and use a writable persistent volume for SQLite. The included [Caddyfile](Caddyfile) is a reverse-proxy example. For the 4K render workflow, use the separate export from Render Cloud.

For a local container deployment, run `docker compose up --build --wait`. Compose applies the Prisma schema in a one-time initialization service, stores SQLite in a named volume, and publishes the app on `127.0.0.1:3000`. Stop it with `docker compose down` to keep the data volume.

To publish a GitHub release, dispatch the [release workflow](.github/workflows/release.yml) against an existing stable `vX.Y.Z` tag that matches `package.json`.

## Security

The hosted server fails closed until operator-provisioned workspace accounts are configured. Local demo mode is explicitly loopback-only; production billing requires verified Stripe events and provider state. Simulated Render Cloud is local-demo-only, while real browser recording remains available. See [SECURITY.md](SECURITY.md) and [the deployment guide](docs/SHIPOS-2-REMEDIATION.md). Do not expose the demo or treat this single-node SQLite deployment as a certified SaaS platform.

## Repository audit

At `5447fa1`, the local Workbench audit scored **83/100**. It found **33 passing, 0 failing, and 7 unverified checks** using checkout evidence. Review the [audit notes](docs/readme-upgrade-audit.md) for the gaps and reproduction command.

## Proof ledger

This table is also the citable facts index for the project. Sources point to the implementation or repository records.

| Claim | Evidence |
| --- | --- |
| The project uses TypeScript, React, Next.js, and Prisma. | [Manifest](package.json) · [TypeScript configuration](tsconfig.json) · [Prisma schema](prisma/schema.prisma) |
| Workbench provides 40 checks, 30 launch assets, and 30 utilities. | [Checks](src/lib/shipos/workbench/checks.mjs) · [Assets](src/lib/shipos/workbench/pack.mjs) · [Utilities](src/lib/shipos/workbench/tools.mjs) · [Catalog tests](tests/workbench.test.mjs) |
| The repository auditor scores 0–100 and provides ranked fixes. | [Audit rules](src/lib/shipos/repo-audit.ts) · [Fix library](src/lib/shipos/fixes.ts) |
| The full package includes an evidence ledger. | [Provenance verifier](src/lib/shipos/provenance.ts) · [Package pipeline](src/lib/shipos/pipeline.ts) |
| Demo Maker prepares voiceover scripts and film scenes. | [Demo engine](src/lib/shipos/demo-engine.ts) · [Demo runner](src/lib/shipos/demo-runner.ts) |
| The optimization pack provides SEO, AEO, and GEO guidance. | [Optimizer](src/lib/shipos/optimizer.ts) · [Catalog](src/lib/shipos/optimize-catalog.ts) |
| The repository has CI, automated tests, and an MIT license. | [Workflow](.github/workflows/ci.yml) · [Tests](tests/) · [License](LICENSE) |
| The repository is public and has a traceable development history. | [Repository](https://github.com/CodesbyFebin/ShipOS) · [Snapshot commit](https://github.com/CodesbyFebin/ShipOS/commit/724a8c752d1555a4cdca7be2f0f75cc9b061a6d9) |

<details>
<summary>Audit trail and claim limits</summary>

The attached snapshot described its own generated claims as verified. This merged README links directly to the relevant source. It treats star and fork counts as a dated snapshot, uses live badges for current values, and describes 4K rendering as an exportable workflow with an in-app simulation. It also keeps repository readiness scores separate from optimizer drafts and omits the unsupported claim that the codebase reads every environment variable listed in the example.

</details>

## Roadmap

See the [Competitor Radar](src/lib/shipos/competitors.ts) for product opportunities and the [release review](docs/release-review.md) for the remaining verification and deployment work identified in ShipOS 1.1. Track proposed milestones in [GitHub Issues](https://github.com/CodesbyFebin/ShipOS/issues).

## FAQ

<details>
<summary>What can I run without the server?</summary>

Run the Workbench CLI on a local Git checkout for audits, launch packs, and utilities. The media command needs FFmpeg. Open the web app to use Video Studio or the server-backed modes.

</details>

<details>
<summary>Is ShipOS free?</summary>

The source is available under the MIT License. Browser WebM export and the offline tools run locally. Third-party rendering, model services, or hosting are subject to their own terms and quotas. The PRO checkout in this repository is a demo.

</details>

<details>
<summary>How do I verify the figures in this README?</summary>

Use the Proof Ledger for code and capability claims, the badges and GitHub Actions for live signals, and the audit notes for the local baseline.

</details>

## Support and community

See [SUPPORT.md](SUPPORT.md) for help. [Open an issue](https://github.com/CodesbyFebin/ShipOS/issues/new) with reproduction steps and versions for a bug, or explain the problem and desired outcome for a feature request. Use the private reporting route described in [SECURITY.md](SECURITY.md) for vulnerabilities.

## Contributing

Fork the repository, create a branch such as `feat/your-feature`, and run the relevant checks. Use descriptive commit subjects such as `feat:`, `fix:`, or `docs:`, and include verification results when you [open a pull request](https://github.com/CodesbyFebin/ShipOS/compare). See [CONTRIBUTING.md](CONTRIBUTING.md) and the [code of conduct](CODE_OF_CONDUCT.md).

## Changelog

See [CHANGELOG.md](CHANGELOG.md) for release notes and the [GitHub commit history](https://github.com/CodesbyFebin/ShipOS/commits/main/) for changes after the latest changelog entry.

## Acknowledgments

Thanks to the [project contributors](https://github.com/CodesbyFebin/ShipOS/graphs/contributors) and Dependabot for the dependency updates recorded in the project history.

## Star history

[![Star history chart](https://api.star-history.com/svg?repos=CodesbyFebin/ShipOS&type=Date)](https://github.com/CodesbyFebin/ShipOS/stargazers)

[Star the repository](https://github.com/CodesbyFebin/ShipOS/stargazers) · [Fork](https://github.com/CodesbyFebin/ShipOS/fork)

## License

MIT. See [LICENSE](LICENSE).
