# ShipOS — The Universal Submission Engine

[![CI](https://img.shields.io/github/actions/workflow/status/CodesbyFebin/ShipOS/ci.yml?branch=main&label=ci)](https://github.com/CodesbyFebin/ShipOS/actions/workflows/ci.yml)
[![codecov](https://img.shields.io/badge/coverage-codecov-blue)](codecov.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-green)](LICENSE)
[![Next.js 16](https://img.shields.io/badge/Next.js-16-black)](https://nextjs.org)
[![TypeScript 5](https://img.shields.io/badge/TypeScript-5-3178c6)](https://www.typescriptlang.org)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-brightgreen)](CONTRIBUTING.md)

**One URL. Every Artifact. Zero Lies.**

ShipOS turns a GitHub repository into a complete, provenance-verified launch kit — and then films it. Paste a repo URL and get an audited README, a 0–100 full-repo score with ranked fixes, an SEO/AEO/GEO 100/100 optimization pack, a cinematic 5-minute demo film, and a 4K render bundle. Every claim is verified against real commits before it ships.

```
repo URL ──► ingest (10 claws) ──► audit (50 checks · 0–100) ──► forge ──► verify ──► ship
                    │
                    ├──► optimize (SEO · AEO · GEO → 100/100 · 54-point pack)
                    ├──► demo film (60s / 150s / 300s · 10 acts · LLM voiceover)
                    ├──► render cloud (Path B · 4K · GPU-quota pipeline)
                    └──► competitor radar (the repo-to-video field, mapped)
```

---

## Table of Contents

- [The Nine Modes](#the-nine-modes)
- [Quick Start](#quick-start)
- [Architecture](#architecture)
- [The zero-lies loop](#the-zero-lies-loop)
- [API Examples](#api-examples)
- [Running your own audit](#running-your-own-audit)
- [Troubleshooting & FAQ](#troubleshooting--faq)
- [Tech Stack](#tech-stack)
- [Contributing](#contributing)
- [License](#license)

---

## The Nine Modes

| Mode | What it does |
|------|--------------|
| **Full Package** | One URL → README, demo script, pitch deck, report, SEO report, repo health, claim ledger, export bundle. Every claim checked against real commits (verified / partial / rejected). |
| **Full Repo Auditor** | Repo-wide deterministic audit: 50 checks × 100 points across Docs 25 · Code Quality 25 · Security 20 · DevOps 15 · Community 15, grades S–F. Every missing point gets a ranked fix with full copy-paste code. Also supports a zero-network **file-list mode** and strictness levels. |
| **Optimization Engine** | Scores Search-Engine (SEO), Answer-Engine (AEO) and Generative-Engine (GEO) visibility 0–100, then ships the 54-point pack: description, topics, `agents.txt`, `llms.txt`, FAQ, JSON-LD, robots AI rules, launch copy — and re-scores to 100/100/100. |
| **Demo Maker** | Repo URL → **5-minute demo film**: 10 acts, ~300s schema, LLM-written voiceover with a deterministic fallback, captions, brief, scene editor, and one-click WebM export or Render Cloud handoff. Audit facts are woven into the story ("audit before filming"). |
| **README Upgrader** | Zero-trust README audit across 8 categories → the full 100/100 README with every fix applied. |
| **Video Studio (Path A)** | Cinematic canvas player + browser recorder. Edit the scene schema, play the story, export WebM instantly — $0, no server. |
| **Render Cloud (Path B)** | Real 4K pipeline on free GPU quotas: GPU bursts for voiceover/banners/captions, CPU Remotion + ffmpeg muxing, daily 300 GPU-second budget ledger, ZIP bundle with deploy files. |
| **Competitor Radar** | The repo-to-video field, mapped: Nov-8 leaderboard of 15 trending tools, 5 category deep-dives, 11-capability feature matrix, 4 field patterns, and the 6 doors it leaves open — ShipOS's roadmap. |
| **PRO** | Gated extras: 4K renders, scheduled auto-audits, public API keys (`/api/v1/audit`), team seats. |

---

## Quick Start

```bash
# 1. install (bun recommended; npm/pnpm work too)
bun install

# 2. configure
cp .env.example .env          # SQLite DATABASE_URL — no other setup needed

# 3. create the database
bun run db:push

# 4. run
bun run dev                   # http://localhost:3000
```

Production build: `bun run build && bun run start`.

---

## Architecture

```
src/
├── app/
│   ├── page.tsx                 # mode rail + view router (9 modes)
│   └── api/
│       ├── ship/                # POST — full package pipeline (fire-and-forget job)
│       ├── projects/            # GET list · GET/DELETE [id] — ship logs
│       ├── audit/               # POST audit · GET/DELETE [id] · offline file-list mode
│       ├── optimize/            # POST optimizer · GET/DELETE [id]
│       ├── demo/                # POST demo maker · GET/DELETE [id]
│       ├── render/              # POST render cloud · GET/DELETE [id]
│       ├── upgrade/             # POST README upgrader
│       ├── pro/                 # PRO license state (demo checkout)
│       ├── scheduled/           # scheduled auto-audits (PRO)
│       ├── team/ · apikeys/     # team seats + public API keys (PRO)
│       ├── feedback/            # per-fix "was this helpful?"
│       └── v1/audit/            # public API (PRO TEAM, key-gated)
├── lib/shipos/                  # the engines
│   ├── ingest.ts / scrape.ts    # repo ingestion: retry + snapshot fallback, never masks 404
│   ├── audit.ts / repo-audit.ts # 50-check deterministic audit engine
│   ├── fixes.ts / generators.ts # ranked fixes with full code + artifact forges
│   ├── optimizer.ts             # SEO/AEO/GEO scoring + 54-point pack (LLM + fallback)
│   ├── story-engine.ts          # scene schema (VideoScript contract)
│   ├── demo-engine.ts / demo-runner.ts  # 5-min demo film builder
│   ├── render-worker.ts / hf-bundle.ts  # Path B worker + ZIP bundle
│   ├── cinema-canvas.ts         # Path A canvas renderer
│   └── competitors.ts           # radar data (15 tools · 5 categories · 4 patterns)
└── ui/                          # design-system kit (Material-3-flavoured, dark first)
```

### The zero-lies loop

Ingestion crawls the live repo (with transient-failure retry + exponential backoff). Every generated claim is cross-checked against the captured facts, and only *verified* claims make it into artifacts. If live ingestion fails, the last good snapshot from the database is used and labeled (`source: snapshot`) — real 404s are never masked.

### Deterministic, always-lands engines

Every LLM-powered step has a deterministic template fallback: the audit is pure code, the demo script builds from repo facts alone, the optimizer's 54-point pack ships even with the LLM offline. The app never shows a dead end.

---

## API Examples

```bash
# full package
curl -X POST localhost:3000/api/ship \
  -H 'content-type: application/json' \
  -d '{"repoUrl": "https://github.com/honojs/hono", "preset": "meta-hackathon"}'

# full repo audit
curl -X POST localhost:3000/api/audit \
  -H 'content-type: application/json' \
  -d '{"repoUrl": "https://github.com/honojs/hono", "strictness": "balanced"}'

# 5-minute demo film
curl -X POST localhost:3000/api/demo \
  -H 'content-type: application/json' \
  -d '{"repoUrl": "https://github.com/honojs/hono", "targetSeconds": 300, "style": "launch"}'

# optimization pack
curl -X POST localhost:3000/api/optimize \
  -H 'content-type: application/json' \
  -d '{"repoUrl": "https://github.com/honojs/hono"}'
```

Jobs are fire-and-forget: POST returns `{ ok, id }`, then poll `GET /api/<engine>/:id` for `status` / `stage` progress.

---

## Running your own audit

The Full Repo Auditor is deterministic, so you can run it headless against any
checkout — no GitHub token, no database, no network:

```bash
bun run audit:local .                 # balanced (default)
bun run audit:local ../my-repo strict # lenient | balanced | strict
bun run audit:local . balanced --json audit.json
```

It prints the same 0–100 score, per-check failures and ranked fixes that the
UI shows, then writes the full report as JSON when you pass `--json`.

## Troubleshooting & FAQ

**`bun run db:push` fails with "Environment variable not found: DATABASE_URL".**
Copy the example env file first: `cp .env.example .env`. SQLite needs nothing
beyond that one line.

**The audit says "no CI workflows" but I added one.**
The auditor reads `.github/workflows/*.yml` at the repository root. A workflow
inside a nested folder, or a `.yaml` file added after the audit snapshot was
taken, will not be picked up — re-run the audit.

**A check looks wrong: the Dockerfile hardening check fails on a hardened file.**
Known limitation: that check only looks for the *presence* of a `Dockerfile`
and cannot read its contents, so it reports a risk rather than a verdict. Treat
it as "review this file", not as a scoring error.

**Scores differ between runs.**
They should not: the engine is pure and the rubric is fixed. If the score moves,
the inputs moved — a repo's README, workflow files or manifest changed between
snapshots. Compare the `source` field: `snapshot` means live ingestion failed
and the last good capture was scored.

**Every LLM step is failing / the copy looks templated.**
That is the deterministic fallback working as designed. Set `OPENAI_API_KEY` (or
the configured provider) in `.env` to enable the LLM pass; nothing breaks
without it.

**The demo film renders black in Firefox.**
Path A uses `MediaRecorder` on a canvas. Firefox needs `media.recorder` enabled
and a tab in the foreground; use Path B (Render Cloud) or Chromium for 4K.

**CI fails before the first step with `fatal: mismatched algorithms: client sha1; server sha256`.**
This repository was created with Git's SHA-256 object format. GitHub's hosted runners
still ship a SHA-1 `git`, so `actions/checkout` cannot clone the repo and every
workflow dies in checkout — no change inside a workflow can fix it. The remedy is a
SHA-1 repository: push this tree to a fresh repo (`gh repo create <name> --public
--source=. --push`) and the same workflows go green with no edits.

**Where do I report a security issue?**
Privately — see [SECURITY.md](SECURITY.md). Please do not open a public issue.

## Tech Stack

- **Next.js 16** (App Router) + **TypeScript 5** (strict)
- **Tailwind CSS 4** + custom **Material-3-flavoured UI kit** (`src/ui`)
- **Prisma ORM + SQLite** (12 models: projects, jobs, quota ledger, PRO state)
- **bun** runtime; WebM via `MediaRecorder`, ZIP via `jszip`
- LLM-enhanced copywriting with deterministic fallbacks

## Scripts

```bash
bun run dev        # dev server (port 3000)
bun run lint       # eslint
bun run db:push    # apply prisma schema
bun run db:generate
bun run build      # production build
bun run start      # production server
```

## Contributing

Contributions are welcome — read [CONTRIBUTING.md](CONTRIBUTING.md) for the
setup, the house rules (deterministic fallbacks, a fix for every check) and the
PR checklist. Long-form design notes live in
[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## License

MIT — see [LICENSE](./LICENSE).
