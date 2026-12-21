# Security

This repository includes an offline Workbench and a single-instance demo application. Keep the demo application behind local or trusted access. Its shared project, job, and demo license APIs are not designed for multi-tenant hosting.

If GitHub private vulnerability reporting is enabled for the repository, use its Security tab. Otherwise, contact the repository maintainer through a private channel before disclosing details.

Include the affected version or commit, impact, prerequisites, and minimal reproduction steps. Keep credentials, personal data, and exploit details out of public issues.

## Deployment posture — what is and is not protected

This is a single-instance developer workbench, not a multi-tenant service. Stated
plainly, so nobody deploys it expecting otherwise:

- **No user identity.** There are no sessions or accounts, so records are not
  scoped per user. Every audit job, project and team row is visible to anyone who
  can reach the deployment.
- **Mutating endpoints are token-gated.** `POST/PATCH/DELETE /api/team`,
  `POST /api/pro` (licence activation) and `/api/apikeys` require
  `SHIPOS_ADMIN_TOKEN` and are refused when it is unset. Read endpoints are open.
- **PRO licences are demo state.** `/api/pro` flips a shared flag; it is not
  billing and must not be treated as entitlement enforcement. A real deployment
  needs payment webhooks with server-side verification.
- **Background jobs are in-process.** Audit, ship, optimize, demo and render run
  as fire-and-forget promises inside the web process; a restart loses them. Run
  one instance, or add a durable queue before scaling.

Before any public multi-tenant deployment: add authentication, scope every record
to an owner, move jobs to a durable queue, and replace the demo licence path with
verified billing.

## API key administration

`GET`, `POST`, and `DELETE` `/api/apikeys` require `SHIPOS_ADMIN_TOKEN`. The server fails closed with HTTP 503 if that variable is unset, and HTTP 401 if the token does not match. Send the token in the `x-shipos-admin-token` header or as `Authorization: Bearer <token>`.

Stored keys are SHA-256 hashes. List responses show only a prefix and the last four characters. The full `skos_` secret is returned once, in the `POST` response at creation. `/api/v1/audit` still accepts the original secret in `x-api-key` and looks it up by hash. Existing plaintext rows are hashed on first successful use or by running `node scripts/migrate-apikeys.mjs` after `bun run db:push`.
## Evidence receipts

The P0 evidence engine can issue a receipt with a schema version, canonical content hash, and optional HMAC-SHA256 signature when `SHIPOS_EVIDENCE_HMAC_KEY` is set. A hash or signature only attests to the receipt bytes, not to the authenticity of an upstream website or GitHub setting that was not fetched.
