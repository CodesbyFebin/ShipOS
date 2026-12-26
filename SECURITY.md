# Security

Report vulnerabilities privately via the repository Security tab (if available) or directly to the maintainer. Include the affected revision, impact, prerequisites and minimal reproduction, but never secrets or personal data.

## Deployment boundary

ShipOS 2.0 separates the static Workbench, explicit **local demonstration**, and hosted authenticated server. Do not expose the local demonstration to the network. The server is designed for one persistent Node.js process with SQLite; this is not an independently audited multi-replica SaaS platform.

- Hosted requests authenticate using HTTP Basic over HTTPS against operator-provisioned SHA-256 digests of **random, at least 32-character credentials**. There is no self-registration, email invitation delivery, password recovery, SSO or public account administration. A team roster entry does not create or change authentication credentials. Rotate credentials through server configuration; do not use human-chosen passwords.
- Roles: OWNER/ADMIN manage roster, keys and billing; MEMBER uses workspace jobs; VIEWER reads non-administrative resources only. Resource IDs are scoped at the Prisma query boundary; all project, artifact, audit, feedback, schedule, team and API-key operations use the authenticated tenant. Old records remain in the reserved `main` local-only namespace; never automatically assign former shared history to a hosted tenant.
- Local demo is explicitly enabled via `SHIPOS_LOCAL_DEMO=1`, with local-only URL and a loopback-bound listener. Never set that flag on a publicly accessible service or tunnel. Docker Compose publishes only to 127.0.0.1 by default; the standalone launcher binds loopback. For hosted mode, remove the flag, configure `SHIPOS_WORKSPACES` and `SHIPOS_PUBLIC_ORIGIN`, and terminate HTTPS at a trusted reverse proxy. Disable direct public access to the backend port.
- JSON mutations reject invalid types, oversized bodies, unsupported media types and other browser origins. Durable workspace and API-key request quotas, bounded job submissions and hashed keys limit misuse. At the reverse proxy additionally enforce network/IP rate limits, request timeout, connection limits, TLS and log redaction. Do not trust incoming forwarded headers as identity.
- Production render simulation is disabled; actual browser recording remains available. ZAI enhancement attempts a real configured integration; deterministic fallback is marked as fallback.
- Billing is disabled unless all Stripe settings are present. Stripe signatures are validated over the raw request with a timestamp tolerance; Checkout/session/subscription state is fetched from Stripe and matched to server-created checkout records and configured prices before entitlements change. Configure webhook delivery and review refunds, subscription lifecycle and replay using a separate Stripe test environment before live deployment. Expired/unverified entitlements fail closed; test mode is opt-in and should never share a production database.
- Durable job status, lease ownership, retry count and backoff survive process restarts. The worker starts with the Node server. A single process and persistent disk are required; use a dedicated queue/DB for multi-replica service.
- G0 server fetches permit only explicitly approved HTTPS origins, pin public IPv4 DNS results, reject redirects and enforce size/time limits. Do not allowlist untrusted domains. Receipts are content attestations, not independent proof that a claim is true. The optional API HMAC key is derived per workspace; older CLI receipts use the CLI key directly.

## Evidence receipts

A finished audit is signed with Ed25519 over the exact stored `auditJson` bytes.
The receipt is detached: it carries the key fingerprint, the SHA-256 digest and
the signature, never the evidence itself.

- **Signing** happens in the same step that marks the job ready, never on read.
  With no signing key configured, audits still complete and are simply unsigned.
- **The key** comes from `SHIPOS_SIGNING_KEY_FILE` (preferred, 0600) or
  `SHIPOS_SIGNING_KEY`. Only Ed25519 is accepted. The private key never leaves
  the process that signs.
- **The registry** is `SHIPOS_TRUSTED_KEYS`, a JSON list of
  `{keyId, publicKeyPem, status}`. `keyId` is the SHA-256 of the public key's
  SPKI DER; an entry whose id does not match its own key is rejected, and one
  malformed entry rejects the whole list. Retired keys still verify older
  receipts; they are just no longer active.
- **Public keys** are served at `GET /api/evidence/keys` without authentication —
  a verifier that must authenticate cannot check evidence independently. A
  verifier must get the key from a channel separate from the evidence itself.
- **Verification** is offline: `node scripts/verify-receipt.mjs <evidence.json>
  <receipt.json> <public-key.pem|keys.json>` exits 0 valid, 1 invalid, 2 usage.
  The third argument may be a registry, in which case the receipt's `keyId`
  selects the entry.

Receipts are stored tenant-scoped in `EvidenceReceipt`, one per
`(tenantId, subjectType, subjectId)`.

## Credentials

Generate a random workspace credential and hash it locally:

```bash
node -e 'const c=require("node:crypto");const token=c.randomBytes(32).toString("base64url");console.log("credential:",token);console.log("tokenHash:",c.createHash("sha256").update(token).digest("hex"))'
```

Store only the digest in the server-side `SHIPOS_WORKSPACES` JSON (see [deployment guide](docs/SHIPOS-2-REMEDIATION.md)); send the credential in Basic auth over TLS. Avoid putting credentials in source, URLs, screenshots or logs. Legacy `SHIPOS_ADMIN_TOKEN` no longer authenticates the hosted server. API keys are hashed, masked on listing and returned once on creation. Hosted key use requires a verified active TEAM licence; legacy local keys are inaccessible from hosted mode.

## Upgrade and verification

Back up SQLite before upgrading. Use `npm run db:push` for development or the additive migration in the packaged/container launcher; legacy data is retained but quarantined. Review the PR and run unit, HTTP/SQLite integration, dependency audit, build, container and CodeQL checks. Do not infer production readiness solely from unit tests. See [ShipOS 2.0 remediation](docs/SHIPOS-2-REMEDIATION.md).
