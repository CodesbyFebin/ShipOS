import { systemDb } from "@/lib/db";
export const runtime = "nodejs";
export async function GET() {
  try {
    await systemDb.rateBucket.count({ take: 1 });
    return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch { return Response.json({ ok: false }, { status: 503 }); }
}
