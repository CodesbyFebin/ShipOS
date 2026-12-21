# ShipOS 2.0 remediation and review gates

This is a review candidate, not a production deployment or independently certified security release.

## Run locally

Node 24 (Node 22.13+ also supported), Bun 1.3.4:

```bash
bun install --frozen-lockfile
cp .env.example .env
mkdir -p prisma/db; touch prisma/db/custom.db
bun run db:push
bun run dev
```

Local demo is loopback-only. It preserves existing shared historical data, simulated checkout, and simulated Render Cloud. Browser recording is real and does not require the cloud simulator.

## Hosted configuration (separate database / backup first)

Remove `SHIPOS_LOCAL_DEMO`. Bind the backend privately; expose a TLS reverse proxy only. Set `SHIPOS_PUBLIC_ORIGIN=https://your-host`. Configure `SHIPOS_WORKSPACES` as a JSON array:

```json
[
  {"tenant":"acme","username":"acme-owner","role":"OWNER","tokenHash":"REPLACE_WITH_SHA256_DIGEST"},
  {"tenant":"acme","username":"acme-viewer","role":"VIEWER","tokenHash":"REPLACE_WITH_DIFFERENT_SHA256_DIGEST"}
]
```

Generate separate random 32-byte credentials (see SECURITY.md), use distinct usernames, replace the placeholders with lowercase SHA-256 hex digests, and store the raw credentials securely. Usernames and tenant IDs are configured by the operator. A browser receives a Basic authentication challenge on the app landing page; API clients send the same credentials over HTTPS. A tenant is a shared workspace, not personal private storage inside that workspace. Roster fields are informational; operator changes to the auth registry are required to onboard/revoke real users. Old shared data remains reserved in `main` and is not silently reassigned to new workspaces.

Use one persistent Node process and SQLite on a durable disk. Back up before migrating. The standalone/container scripts use the additive `scripts/migrate-v2.mjs` migration, preserving old records. For source deployment run `bun run db:push` after backup, or run the migration explicitly with an absolute SQLite path. Never run multiple worker replicas without external queue/DB design. The system worker processes persisted jobs serially with leases, heartbeat and three bounded attempts. Expensive job submissions have separate durable quotas. Scheduled audit records preserve the existing manual-run workflow; do not claim a hosted automatic scheduler has been certified.

## Stripe (selected provider)

Configure three exact distinct Stripe Price IDs (monthly recurring PRO, one-time lifetime PRO, recurring TEAM), `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` and the HTTPS origin. Set up the Stripe Customer Portal (including subscription cancellation). Register `POST https://your-host/api/billing/webhook` for:
- `checkout.session.completed`
- `checkout.session.async_payment_succeeded`
- `customer.subscription.updated`
- `customer.subscription.deleted`
- `charge.refunded`
- `charge.dispute.created`

Use a separate staging instance and DB with `SHIPOS_STRIPE_TEST_MODE=1` and Stripe test credentials. A test-mode key is rejected by default. Complete a genuine Stripe test Checkout for every price, confirm webhook signatures, replay an event, check that cancelled/expired subscriptions and refunded/disputed lifetime purchases do not retain paid access. Verify renewal, portal, asynchronous payment, and webhook-delivery retry flows. No production provider is mocked; until configuration and these end-to-end checks are complete, billing is **not certified live**.

The API communicates directly with Stripe's fixed HTTPS REST endpoint, pins an API version, creates Checkout sessions server-side, verifies raw-body webhook HMACs and timestamps, retrieves authoritative payment/subscription status and price, matches the checkout to a persisted attempt and tenant, and records handled event IDs. A browser redirect is not proof of payment. The app never accepts a caller-supplied Stripe price or tenant. Never put Stripe keys in client code.

## Automated checks

```bash
bun run db:generate
npm test
npm run lint:workbench
npm run typecheck
npm run audit
npm run build
npm run test:integration
docker compose up --build --wait
curl -f http://127.0.0.1:3000/api/health
docker compose down
```

The HTTP suite starts an actual standalone Next.js server and disposable SQLite database, checks private endpoints and cross-tenant reads/exports/deletes, malformed and oversized payloads, role/CSRF restrictions, real offline audit persistence, rate limits, job recovery, and explicit local demo versus hosted access. Stripe cryptographic tests use synthetic signing fixtures only; real Stripe Checkout needs configured test credentials. The self-hosted Git checkout workaround selects the Git object format from the actual revision hash and verifies the checked-out revision; hosted runner compatibility remains subject to CI.

## Required review before merge

- Successful Node 22 and 24 CI, Docker smoke, CodeQL, dependency audit, and review.
- Enable a branch ruleset requiring PRs and required checks; remove bypasses where appropriate. Settings are separate from this source PR.
- Verify Stripe staging and a real provider-backed job with the deployed environment.
- Confirm HTTPS reverse proxy, upstream rate limits, backup/restore, secret rotation and workspace credential provisioning.
- No claim of 100/100 security, hosted automatic schedule certification, public user management, or a real cloud renderer. Do not merge or publish a release until acceptance gates pass.
