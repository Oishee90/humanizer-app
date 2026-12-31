import { describe, expect, it, vi } from 'vitest';
import worker, { type Env } from './index';
import { MAX_CHARS } from './prompt';

const SITE = 'https://oishee90.github.io';
const good = { text: 'Hello there.', docType: 'essay', tone: 'neutral' };
const env = (run: Env['AI']['run'] = async () => ({ response: ' Hi. ' }), success = true): Env => ({
  AI: { run }, LIMITER: { limit: async () => ({ success }) }, MODEL: 'm', ALLOWED_ORIGINS: `${SITE},http://localhost:4173`,
});
const post = (body: unknown, origin = SITE) =>
  new Request('https://api.test/rewrite', { method: 'POST', headers: { Origin: origin }, body: JSON.stringify(body) });

describe('rewrite service', () => {
  it('rewrites text for the site', async () => {
    const res = await worker.fetch(post(good), env());
    expect(res.status).toBe(200);
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe(SITE);
    expect(await res.json()).toEqual({ text: 'Hi.' });
  });

  it('reads the other answer shape', async () => {
    const res = await worker.fetch(post(good), env(async () => ({ choices: [{ message: { content: 'Yo.' } }] })));
    expect(await res.json()).toEqual({ text: 'Yo.' });
  });

  it('refuses other sites, bad input and long text without calling the AI', async () => {
    const run = vi.fn(async () => ({ response: 'x' }));
    expect((await worker.fetch(post(good, 'https://evil.test'), env(run))).status).toBe(403);
    expect((await worker.fetch(post({ ...good, docType: 'toString' }), env(run))).status).toBe(400);
    expect((await worker.fetch(post({ ...good, text: ' ' }), env(run))).status).toBe(400);
    expect((await worker.fetch(post({ ...good, text: 'a'.repeat(MAX_CHARS + 1) }), env(run))).status).toBe(413);
    expect((await worker.fetch(post(good), env(run, false))).status).toBe(429);
    expect(run).not.toHaveBeenCalled();
  });

  it('explains the daily limit and hides other errors', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const fail = (m: string) => env(async () => { throw new Error(m); });
    expect(await (await worker.fetch(post(good), fail('4006: you have used up your daily free allocation of 10,000 neurons'))).json()).toEqual({ error: 'daily_limit' });
    expect(await (await worker.fetch(post(good), fail('secret detail'))).json()).toEqual({ error: 'ai_failed' });
  });
});
