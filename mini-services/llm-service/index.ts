// ShipOS LLM sidecar — exposes z-ai-web-dev-sdk chat completions over HTTP so the
// Cloudflare Worker (workerd) can refine narratives without Node-only dependencies.
// Credentials are auto-discovered by the SDK from /etc/.z-ai-config.
import ZAI from 'z-ai-web-dev-sdk';

const PORT = Number(process.env.LLM_SERVICE_PORT || 3031);
const MAX_MESSAGES = 24;
const MAX_CONTENT_CHARS = 24000;

let zaiPromise: Promise<any> | null = null;
function getClient(): Promise<any> {
  zaiPromise ??= ZAI.create();
  return zaiPromise;
}

function sanitizeMessages(raw: unknown): { role: string; content: string }[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((m: any) => m && typeof m.content === 'string' && ['system', 'assistant', 'user'].includes(m.role))
    .slice(0, MAX_MESSAGES)
    .map((m: any) => ({ role: m.role, content: m.content.slice(0, MAX_CONTENT_CHARS) }));
}

Bun.serve({
  port: PORT,
  idleTimeout: 120, // seconds; generous for long completions
  async fetch(req) {
    const url = new URL(req.url);
    if (url.pathname === '/health') {
      try {
        await getClient();
        return Response.json({ ok: true, service: 'llm-service', provider: 'z-ai-web-dev-sdk' });
      } catch (error: any) {
        return Response.json({ ok: false, service: 'llm-service', error: String(error?.message ?? error) }, { status: 500 });
      }
    }
    if (url.pathname === '/v1/chat' && req.method === 'POST') {
      try {
        const body = await req.json().catch(() => null);
        const messages = sanitizeMessages((body as any)?.messages);
        if (!messages.length) {
          return Response.json({ error: 'messages array with role/content is required.' }, { status: 400 });
        }
        const client = await getClient();
        const completion = await client.chat.completions.create({
          messages,
          thinking: { type: (body as any)?.thinking === true ? 'enabled' : 'disabled' },
        });
        const content = completion?.choices?.[0]?.message?.content;
        if (typeof content !== 'string' || !content.trim()) {
          return Response.json({ error: 'Empty completion.' }, { status: 502 });
        }
        return Response.json({
          content,
          model: completion?.model ?? 'zai-default',
          provider: 'z-ai-web-dev-sdk',
        });
      } catch (error: any) {
        return Response.json({ error: String(error?.message ?? error) }, { status: 502 });
      }
    }
    // Delivery test target: a deterministic webhook receiver for wiring checks.
    if (url.pathname === '/hook-test' && req.method === 'POST') {
      const payload = await req.text();
      return Response.json({ received: true, bytes: payload.length });
    }
    return Response.json({ error: 'Not found.' }, { status: 404 });
  },
});

console.log(`[llm-service] listening on http://127.0.0.1:${PORT}`);
