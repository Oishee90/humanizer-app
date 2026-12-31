import { cleanAnswer, keepsFacts, toBlocks } from './chunks';
import { humanize } from './humanize';
import type { HumanizeOptions } from './types';

/** Address of the service in /server. Without it, the app falls back to basic cleanup. */
const API_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');
export const hasOnlineAi = API_URL !== '';
export const MAX_CHARS = 4000;

const MESSAGES: Record<string, string> = {
  too_fast: 'You are going a bit fast. Wait a minute, then try again.',
  daily_limit: "Today's free AI limit has been used up. It resets every day at midnight UTC.",
  too_long: 'One paragraph is too long. Split it into smaller paragraphs and try again.',
};
const DEFAULT_MESSAGE = 'The AI did not answer. Try again in a moment.';

async function ask(text: string, o: HumanizeOptions, signal: AbortSignal): Promise<string> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}/rewrite`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, docType: o.docType, tone: o.tone }),
      signal: AbortSignal.any([signal, AbortSignal.timeout(60_000)]),
    });
  } catch (error) {
    if (signal.aborted) throw error;
    throw new Error('Could not reach the AI. Check your internet connection and try again.');
  }
  const body = (await response.json().catch(() => ({}))) as { text?: string; error?: string };
  if (!response.ok || !body.text) throw new Error(MESSAGES[body.error ?? ''] ?? DEFAULT_MESSAGE);
  return cleanAnswer(body.text);
}

/**
 * Rewrites paragraph by paragraph. A rewrite that loses a number, quotation,
 * citation or link is retried once, then replaced by a light local edit.
 */
export async function rewriteOnline(
  text: string, o: HumanizeOptions, onText: (t: string) => void, onProgress: (m: string) => void, signal: AbortSignal,
): Promise<{ text: string; kept: number }> {
  const blocks = toBlocks(text);
  const total = blocks.filter((b) => b.rewrite).length;
  if (blocks.some((b) => b.rewrite && b.text.length > MAX_CHARS)) throw new Error(MESSAGES.too_long);
  const tidy = (s: string): string => humanize(s, { ...o, strength: 'light' }).text;
  const done: string[] = [];
  let count = 0;
  let kept = 0;

  for (const block of blocks) {
    if (block.rewrite) {
      onProgress(total > 1 ? `Rewriting paragraph ${++count} of ${total}` : 'Rewriting');
      let answer = await ask(block.text.trim(), o, signal);
      if (!keepsFacts(block.text, answer)) answer = await ask(block.text.trim(), o, signal);
      if (keepsFacts(block.text, answer)) {
        done.push(tidy(answer));
      } else {
        done.push(tidy(block.text));
        kept++;
      }
    } else {
      done.push(block.text);
    }
    onText(done.join('\n'));
  }
  return { text: done.join('\n'), kept };
}
