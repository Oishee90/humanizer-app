import { countWords, isProse, protect } from './text';

export interface Block {
  text: string;
  /** False for headings, greetings, sign-offs and blank lines, which stay as they are. */
  rewrite: boolean;
}

/** Splits a document into lines; joining the blocks with newlines gives it back exactly. */
export function toBlocks(text: string): Block[] {
  return text.replace(/\r\n?/g, '\n').split('\n').map((line) => ({
    text: line,
    // A long last line often lacks its full stop, so length counts as well.
    rewrite: countWords(line) >= 8 && !/^\s*(?:[-*•#>]|\d+[.)])\s/.test(line) && (isProse(line) || countWords(line) >= 15),
  }));
}

/** Removes the wrapping that small models add around an answer. */
export function cleanAnswer(answer: string): string {
  return answer
    .replace(/<think>[\s\S]*?<\/think>/g, '')
    .trim()
    .replace(/^(?:sure|okay|certainly|here(?:['’]s| is| are))\b[^\n]*:\s*\n+/i, '')
    .replace(/^["“]([^"“”]*)["”]$/, '$1')
    .replace(/\s*\n+\s*/g, ' ')
    .trim();
}

/** True when the rewrite kept every quotation, citation, link, prompt and number, and a sane length. */
export function keepsFacts(original: string, rewrite: string): boolean {
  const { masked, restore } = protect(original);
  const spans = [...masked.matchAll(/\uE000\d+\uE001/g)].map((m) => restore(m[0]));
  const numbers = masked.replace(/\uE000\d+\uE001/g, ' ').match(/\d+(?:[.,]\d+)*/g) ?? [];
  const ratio = countWords(rewrite) / Math.max(1, countWords(original));
  return ratio > 0.45 && ratio < 1.8 && [...spans, ...numbers].every((s) => rewrite.includes(s));
}
