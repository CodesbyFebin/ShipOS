# Security Policy

## Supported versions

| Version | Supported |
| ------- | --------- |
| `main` (latest) | Yes |
| Older tags | No — upgrade first |

ShipOS runs locally with a SQLite database and an optional LLM key, so most
issues will be about the ingestion surface (arbitrary repo URLs) and the
public API (`/api/v1/audit`).

## Reporting a vulnerability

**Please do not open a public issue for a security problem.**

Use GitHub's private vulnerability reporting instead:

1. Open https://github.com/CodesbyFebin/ShipOS/security/advisories/new
2. Include reproduction steps, affected version/commit, and impact.

Alternatively, open the repository's **Security** tab and choose
**Advisories → Report a vulnerability**.

You will get an acknowledgement within 72 hours, and a fix or mitigation plan
within 14 days. Reporters are credited in the fix's release notes unless they
ask to stay anonymous.

## Scope notes

In scope:

- Server-side request forgery or SSRF in repo ingestion / scraping
- Injection through generated artifacts (README, JSON-LD, `llms.txt`)
- Auth or key-handling flaws in the PRO endpoints (`/api/v1/*`, API keys)
- Committed secrets, dependency confusion, path traversal in export bundles

Out of scope:

- Findings that need a modified local `.env` or a patched dependency
- Rate-limit or denial-of-service reports against a self-hosted instance
- Output of an LLM provider used through the optional enhancement path

## Hardening for self-hosters

- Never commit `.env`; copy `.env.example` and keep `DATABASE_URL` local.
- Rotate any key that has ever been pasted into an issue or a log.
- Put the app behind a reverse proxy (see `Caddyfile`) and do not expose
  `/api/*` to the public internet without an API key.
