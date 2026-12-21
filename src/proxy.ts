import { NextRequest, NextResponse } from "next/server";
import { authenticate, unauthorized } from "@/lib/shipos/security.mjs";

// Challenge at navigation so browsers retain Basic credentials for same-origin API requests.
// API handlers independently authorize themselves; health, static assets and Stripe webhook are not challenged here.
export function proxy(req: NextRequest) {
  if (!authenticate(req)) return unauthorized();
  return NextResponse.next();
}
export const config = { matcher: ["/", "/repo-kit/:path*"] };
