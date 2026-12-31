import { countWords, isProse, protect, splitSentences } from './text';
const NUMBER_WORD =
  /\b(?:two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty|half|dozen|twice)\b/i;
// "We" and "our" are left out: generic text uses them for people in general.
const PERSONAL = /\b(?:I|my|me|mine)\b|\bI['’](?:m|ve|d|ll)\b/i;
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
