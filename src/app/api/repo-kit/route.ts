import { secure } from "@/lib/shipos/workspace";
import { scanRepoKit } from "@/lib/shipos/repo-kit.mjs";

async function handlePOST(request: Request) {
  const payload = await request.json().catch(() => null);
  if (typeof payload?.repo !== "string" || payload.repo.length > 180) {
    return Response.json({ error: "Enter a public GitHub repository." }, { status: 400 });
  }

  const encoder = new TextEncoder();
  const stream = new TransformStream<Uint8Array>();
  const writer = stream.writable.getWriter();
  const send = (event: object) => writer.write(encoder.encode(JSON.stringify(event) + "\n"));
  void (async () => {
    try {
      const result = await scanRepoKit(payload.repo, (stage) => { void send({ stage }).catch(() => {}); }, fetch, process.env.SHIPOS_LOCAL_DEMO === "1" && !process.env.SHIPOS_WORKSPACES ? process.env.GITHUB_TOKEN : undefined);
      await send({ result });
    } catch (error) {
      await send({ error: error instanceof Error ? error.message : "Repository scan failed." }).catch(() => {});
    } finally {
      await writer.close().catch(() => {});
    }
  })();
  return new Response(stream.readable, { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" } });
}

export const POST = secure(handlePOST, {});
