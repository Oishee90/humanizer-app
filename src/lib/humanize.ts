import { CONTRACTIONS, RULES, SUBJECT_CONTRACTIONS } from './rules';
import { capitalize, countWords, isProse, protect, splitSentences } from './text';
import type { HumanizeOptions } from './types';

export interface HumanizeResult {
  text: string;
  /** Number of individual edits made. */
  changes: number;
}

const SUBJECT = "(?:I|it|this|that|these|those|they|we|he|she|you|there)";
const startsUpper = (s: string): boolean => /^[A-Z]/.test(s);
const articleFor = (word: string): string =>
  /^[aeiou]/i.test(word) && !/^(?:us(?:e|i)|uni|one|eu)/i.test(word) ? 'an' : 'a';

/** Rewrites text with local rules. Same input and options always give the same output. */
export function humanize(input: string, options: HumanizeOptions): HumanizeResult {
  let changes = 0;
  const { masked, restore } = protect(input.replace(/\r\n?/g, '\n'));

  const swapPhrases = (line: string): string => {
    let out = line;
    for (const rule of RULES) {
      if (rule.skip?.includes(options.docType)) continue;

      if (rule.use === '') {
        out = out.replace(
          new RegExp(`(?<![\\w-])${rule.find}(\\s*)(\\S?)`, 'gi'),
          (m, _space: string, next: string) => {
            changes++;
            return startsUpper(m) ? next.toUpperCase() : next;
          },
        );
        continue;
      }

      out = out.replace(
        new RegExp(`(?<![\\w-])(?:(an?)(\\s+))?(${rule.find})(?![\\w-])`, 'gi'),
        (m, article: string | undefined, gap: string | undefined, phrase: string) => {
          if (phrase.length > 1 && phrase === phrase.toUpperCase()) return m;
          changes++;
          if (article) {
            const fixed = articleFor(rule.use);
            return `${startsUpper(article) ? capitalize(fixed) : fixed}${gap}${rule.use}`;
          }
          return startsUpper(phrase) ? capitalize(rule.use) : rule.use;
        },
      );
    }

    // "not only saves time but also cuts cost" → "saves time and cuts cost"
    out = out.replace(
      /\bnot only (?!do|does|did|is|are|was|were|has|have|can|will)([^.;!?\n]+?),? but also /g,
      (_, first: string) => {
        changes++;
        return `${first} and `;
      },
    );
    // Dashes used as punctuation become commas; number ranges have no spaces and stay.
    out = out.replace(/(?<=[\p{L}\uE001)])(?:\s*—\s*|\s+–\s+)(?=[\p{L}\uE000(])/gu, () => {
      changes++;
      return ', ';
    });
    return out;
  };

  const contract = (line: string): string => {
    let out = line;
    const apply = (list: [string, string][], tail: string): void => {
      for (const [full, short] of list) {
        out = out.replace(new RegExp(`\\b${full}${tail}`, 'gi'), (m) => {
          // Leave shouting and Title Case headings alone.
          if (m === m.toUpperCase() && m.length > 4) return m;
          changes++;
          return startsUpper(m) ? capitalize(short) : short;
        });
      }
    };
    apply(CONTRACTIONS, '\\b(?! only)');
    // Skip clause endings ("as good as it is") and "that is, …".
    apply(SUBJECT_CONTRACTIONS, "(?= [a-z])(?! to\\b)(?<!\\b(?:than|as|what|how|who|where) \\w+ \\w+)");
    return out;
  };

  const splitLong = (sentence: string): string[] => {
    if (countWords(sentence) < 22) return [sentence];
    const joints = new RegExp(
      `;\\s+(?:however,\\s+)?(?=\\S)|,\\s+(and|but|so)\\s+(?=${SUBJECT}\\s)`,
      'g',
    );
    for (const m of sentence.matchAll(joints)) {
      const head = sentence.slice(0, m.index);
      const tail = sentence.slice(m.index + m[0].length);
      // A list separated by semicolons is not two sentences.
      if (m[0].startsWith(';') && /;/.test(tail)) return [sentence];
      if (countWords(head) < 7 || countWords(tail) < 5) continue;
      // Splitting after "If…", "While…" and similar would leave a fragment.
      if (/^(?:if|when|while|although|because|since|unless|though|whether|after|before)\b/i.test(sentence)) continue;
      changes++;
      const opener = m[1] === 'but' ? 'But ' : m[1] === 'so' ? 'So ' : '';
      return [`${head}.`, opener ? opener + tail : capitalize(tail)];
    }
    return [sentence];
  };

  const joinShort = (sentences: string[]): string[] => {
    const out: string[] = [];
    let justJoined = false;
    for (const s of sentences) {
      const prev = out.at(-1);
      if (
        prev && !justJoined &&
        countWords(prev) <= 8 && countWords(s) <= 9 &&
        /^[A-Z].*[^.]\.$/.test(prev) && /\.$/.test(s) && !/[,;:]/.test(prev + s) &&
        /^(?:It|They|We|He|She|This)\s/.test(s)
      ) {
        out[out.length - 1] = `${prev.slice(0, -1)}, and ${s.charAt(0).toLowerCase()}${s.slice(1)}`;
        changes++;
        justJoined = true;
      } else {
        out.push(s);
        justJoined = false;
      }
    }
    return out;
  };

  const lines = masked.split('\n').map((line) => {
    if (!line.trim()) return line;
    let out = swapPhrases(line);
    if (options.tone !== 'formal') out = contract(out);
    if (options.strength === 'full' && isProse(out)) {
      const indent = out.match(/^\s*/)?.[0] ?? '';
      const split = splitSentences(out).flatMap(splitLong);
      out = indent + (split.length > 2 ? joinShort(split) : split).join(' ');
    }
    return out;
  });

  return { text: restore(lines.join('\n')), changes };
}
