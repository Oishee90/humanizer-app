import { DOC_NAMES, systemPrompt, TONES } from './prompt';

export interface Env {
  AI: { run(model: string, input: object): Promise<unknown> };
  LIMITER: { limit(o: { key: string }): Promise<{ success: boolean }> };
  MODEL: string;
  ALLOWED_ORIGINS: string;
}

export const MAX_CHARS = 4000;

/** Models answer in one of two shapes, depending on the family. */
function answerOf(result: unknown): string {
  const r = result as { response?: unknown; choices?: { message?: { content?: unknown } }[] } | null;
  const text = r?.response ?? r?.choices?.[0]?.message?.content;
  return typeof text === 'string' ? text.trim() : '';
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const origin = request.headers.get('Origin') ?? '';
    const allowed = env.ALLOWED_ORIGINS.split(',').includes(origin);
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
      Vary: 'Origin',
      ...(allowed && {
        'Access-Control-Allow-Origin': origin,
        'Access-Control-Allow-Methods': 'POST',
        'Access-Control-Allow-Headers': 'Content-Type',
      }),
    };
    const reply = (status: number, body: object): Response => new Response(JSON.stringify(body), { status, headers });

    if (!allowed) return reply(403, { error: 'forbidden' });
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    if (request.method !== 'POST' || new URL(request.url).pathname !== '/rewrite') return reply(404, { error: 'not_found' });

    // Protects the shared daily allowance from one visitor using all of it.
    const key = request.headers.get('CF-Connecting-IP') ?? 'unknown';
    if (!(await env.LIMITER.limit({ key })).success) return reply(429, { error: 'too_fast' });

    const body = (await request.json().catch(() => null)) as { text?: unknown; docType?: unknown; tone?: unknown } | null;
    const { text, docType, tone } = body ?? {};
    if (
      typeof text !== 'string' || !text.trim() ||
      typeof docType !== 'string' || !Object.hasOwn(DOC_NAMES, docType) ||
      typeof tone !== 'string' || !Object.hasOwn(TONES, tone)
    ) return reply(400, { error: 'bad_request' });
    if (text.length > MAX_CHARS) return reply(413, { error: 'too_long' });

    try {
      const result = await env.AI.run(env.MODEL, {
        messages: [
          { role: 'system', content: systemPrompt(docType, tone) },
          { role: 'user', content: text },
        ],
        temperature: 0.8,
        max_tokens: 1500,
      });
      const answer = answerOf(result);
      return answer ? reply(200, { text: answer }) : reply(502, { error: 'ai_failed' });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      // The visitor's text is never logged.
      console.error('AI error:', message);
      return /4006|neurons|daily free allocation/i.test(message)
        ? reply(503, { error: 'daily_limit' })
        : reply(502, { error: 'ai_failed' });
    }
  },
};
