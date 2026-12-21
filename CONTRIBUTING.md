# Contributing to ShipOS

Thanks for being here. Every issue report, doc fix and pull request makes this
project better.

## Development setup

Prerequisites: **Node.js >= 20** and **bun** (recommended; `npm` works too).

```bash
git clone https://github.com/CodesbyFebin/ShipOS.git shipos
cd shipos
bun install
cp .env.example .env      # SQLite DATABASE_URL — nothing else needed
bun run db:push
bun run dev               # http://localhost:3000
```

Useful commands:

| Command | What it does |
| --- | --- |
| `bun run dev` | Dev server on port 3000 |
| `bun run build` | Production build (standalone output) |
| `bun run lint` | ESLint over the whole tree |
| `bun run test` | Vitest suite |
| `bun run test:coverage` | Vitest with a coverage report |
| `bun run audit:local .` | Run ShipOS's own auditor against a local checkout |
| `bun run db:push` | Apply the Prisma schema to SQLite |

## How to contribute

1. **Open an issue first** for anything non-trivial — better to align before
   you spend hours.
2. Fork, then branch: `git checkout -b feat/my-feature`.
3. Make the change, with tests for any new engine behaviour.
4. Run `bun run lint && bun run test` locally. CI runs them again on Node 20
   and 22.
5. Open a pull request using the PR template.

## Where things live

- `src/lib/shipos/*` — the engines (ingest, audit, optimizer, demo, render).
  These are pure and deterministic; keep them free of React and of network
  calls except in `ingest.ts` / `scrape.ts`.
- `src/app/api/*` — thin route handlers; jobs are fire-and-forget and persist
  to Prisma.
- `src/components/shipos/*` — the nine modes.
- `src/ui/*` — the design-system kit.
- `docs/` — long-form material (start with `docs/ARCHITECTURE.md`).

## House rules

- Every LLM-powered step needs a deterministic fallback. The app must never
  show a dead end.
- No new check may be added to the audit without a matching fix in
  `src/lib/shipos/fixes.ts`.
- Prefer a pure function in `src/lib/shipos` over logic inside a component.
- Never log or persist secrets, tokens or full repo contents.

## Commit convention

[Conventional Commits](https://www.conventionalcommits.org):

- `feat: add X` — new capability
- `fix: correct Y` — bug fix
- `docs: improve Z` — documentation
- `chore: bump deps` — maintenance
- `ci: cache bun install` — pipeline changes

## Pull request checklist

- [ ] `bun run lint` and `bun run test` pass
- [ ] New behaviour is documented (README / `docs/`)
- [ ] No secrets, `.env` files or large binaries committed

## Code of Conduct

By participating you agree to the [Code of Conduct](CODE_OF_CONDUCT.md).
