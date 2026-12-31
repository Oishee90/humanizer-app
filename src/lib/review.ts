import { countWords, isProse, protect, splitSentences } from './text';
import type { DocType } from './types';

export interface GenericSentence {
  /** Exact text as it appears in the document, so it can be replaced. */
  sentence: string;
  question: string;
}

const NUMBER_WORD =
  /\b(?:two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty|half|dozen|twice)\b/i;
const PERSONAL = /\b(?:I|my|me|mine|our|us|we)\b|\bI['’](?:m|ve|d|ll)\b/i;
// A capital after a lowercase word or comma is a name, not a sentence start.
const NAME = /[\p{Ll},]\s+(?!I\b)\p{Lu}[\p{L}]+/u;
const CITATION = /\[\d+(?:[,–-]\s*\d+)*\]|\([^()]*\b(?:1[5-9]|20)\d{2}[a-z]?\b[^()]*\)/;
const PROMPT = /\[[^\]\d][^\]]*\]/;

/** True when a sentence holds something only this writer or a source could supply. */
export function isConcrete(sentence: string): boolean {
  if (PROMPT.test(sentence)) return false;
  return (
    CITATION.test(sentence) || /\d/.test(sentence) || /["“]/.test(sentence) ||
    NUMBER_WORD.test(sentence) || PERSONAL.test(sentence) || NAME.test(sentence)
  );
}

/** Complete sentences of five words or more, with their original wording. */
export function longSentences(text: string): string[] {
  const { masked, restore } = protect(text);
  return masked
    .split('\n')
    .filter((line) => isProse(line) || /\uE001\s*$/.test(line))
    .flatMap(splitSentences)
    .map(restore)
    .filter((s) => countWords(s) >= 5);
}

function questionFor(sentence: string, docType: DocType): string {
  if (PROMPT.test(sentence)) return 'Fill this in with your own information.';
  if (/\b(?:many|several|some|various|most|often|sometimes)\b/i.test(sentence)) {
    return 'How many, or which ones? Give a number or a name.';
  }
  if (docType === 'essay' || docType === 'research') {
    return 'What backs this up? Add a source you read, a figure or a real case.';
  }
  if (/\b(?:people|students|companies|teams|customers|users|employees)\b/i.test(sentence)) {
    return 'Who exactly? Describe one you know.';
  }
  if (/\b(?:can|could|may|helps?|improves?|makes?|saves?)\b/i.test(sentence)) {
    return 'When did you see this happen? What changed?';
  }
  return 'What did you see, do or read that makes you say this?';
}

/** Sentences that could appear in anyone's text, each with a question for the writer. */
export function findGeneric(text: string, docType: DocType): GenericSentence[] {
  const unique = new Set(longSentences(text).filter((s) => !isConcrete(s)));
  return [...unique].map((sentence) => ({ sentence, question: questionFor(sentence, docType) }));
}

const finish = (s: string): string => {
  const t = s.trim();
  return /[.!?]["'”’)\]]*$/.test(t) ? t : `${t}.`;
};

/** Puts the writer's own words into the text, exactly as typed apart from a final full stop. */
export function applyDetail(text: string, sentence: string, detail: string, how: 'replace' | 'after'): string {
  const at = text.indexOf(sentence);
  if (at < 0 || !detail.trim()) return text;
  const insert = how === 'replace' ? finish(detail) : `${sentence} ${finish(detail)}`;
  return text.slice(0, at) + insert + text.slice(at + sentence.length);
}
