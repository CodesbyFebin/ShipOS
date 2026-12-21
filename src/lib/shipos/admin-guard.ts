/**
 * Admin gate for routes that mutate shared state.
 *
 * The demo has no user identity, so destructive endpoints were open to anyone
 * who could reach the deployment: team members could be created, re-roled or
 * deleted, and a PRO licence could be activated without payment. This reuses the
 * token mechanism api-keys already uses (`SHIPOS_ADMIN_TOKEN` +
 * `x-shipos-admin-token`, or `Authorization: Bearer …`) instead of inventing a
 * second scheme.
 *
 * Unset token means the mutation is disabled rather than open — the same
 * fail-closed behaviour as /api/apikeys.
 */
import { NextResponse } from "next/server";
import { ADMIN_TOKEN_ENV, authorizeAdmin, readAdminToken } from "./api-keys.mjs";

export function requireAdmin(req: Request): NextResponse | null {
  const verdict = authorizeAdmin(process.env[ADMIN_TOKEN_ENV], readAdminToken(req.headers));
  if (verdict.ok) return null;
  return NextResponse.json(
    {
      ok: false,
      error:
        verdict.status === 503
          ? "Team and licence changes are disabled until SHIPOS_ADMIN_TOKEN is set."
          : "Unauthorized",
      hint: verdict.status === 503 ? "Set SHIPOS_ADMIN_TOKEN and send it as x-shipos-admin-token." : undefined,
    },
    { status: verdict.status },
  );
}
