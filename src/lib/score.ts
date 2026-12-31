import { CONTRACTIONS, RULES } from './rules';
import { isConcrete, longSentences } from './review';
import { countWords, isProse, protect, splitSentences } from './text';
import type { DocType } from './types';

export interface Signal {
  label: string;
  detail: string;
  /** 0 = reads naturally, 1 = strong machine-like pattern. */
  level: number;
}

export interface Score {
  /** 0–100 estimate, or null when the text is too short to judge. */
  value: number | null;
  words: number;
  signals: Signal[];
  phrases: string[];
}

export const MIN_WORDS = 40;

const EXTRA_PHRASES = [
  'however,', 'nevertheless,', 'tapestry', 'realm', 'beacon', 'game-changer', 'unlock the (?:power|potential)',
  'holistic', 'synergy', 'landscape', 'not only', 'dynamic', 'innovative', 'significantly', 'ultimately,',
];

const clamp = (n: number): number => Math.min(1, Math.max(0, n));

/**
 * Estimates how machine-written a text looks from patterns on the page.
 * This is a transparent heuristic, not a trained classifier, and its number will
 * not match commercial detectors.
 */
export function scoreText(text: string, docType: DocType): Score {
  const words = countWords(text);
  const { masked } = protect(text);

  const phrases: string[] = [];
  const patterns = [
    ...RULES.filter((rule) => !rule.skip?.includes(docType)).map((rule) => rule.find),
    ...EXTRA_PHRASES,
  ];
  // Blank out each hit so nested patterns are not counted twice.
  let remaining = masked;
  for (const p of patterns) {
    remaining = remaining.replace(new RegExp(`(?<![\\w-])(?:${p})(?![\\w-])`, 'gi'), (m) => {
      phrases.push(m.replace(/,$/, ''));
      return ' ';
    });
  }

  if (words < MIN_WORDS) return { value: null, words, signals: [], phrases };

  const sentences = masked.split('\n').filter(isProse).flatMap(splitSentences);
  const parts: { weight: number; signal: Signal }[] = [];

  const full = longSentences(text);
  if (full.length > 0) {
    const generic = full.filter((s) => !isConcrete(s)).length;
    parts.push({
      weight: 60,
      signal: {
        label: 'Generic sentences',
        detail: generic === 0 ? 'All have a specific detail' : `${generic} of ${full.length}`,
        level: generic / full.length,
      },
    });
  }

  const density = (phrases.length / words) * 100;
  parts.push({
    weight: 25,
    signal: {
      label: 'Stock phrases',
      detail: phrases.length === 0 ? 'None found' : `${phrases.length} found`,
      level: clamp(density / 4),
    },
  });

  if (sentences.length >= 4) {
    const lengths = sentences.map(countWords);
    const mean = lengths.reduce((a, b) => a + b, 0) / lengths.length;
    const sd = Math.sqrt(lengths.reduce((a, n) => a + (n - mean) ** 2, 0) / lengths.length);
    const level = clamp((0.6 - sd / mean) / 0.4);
    parts.push({
      weight: 15,
      signal: {
        label: 'Sentence rhythm',
        detail: level > 0.6 ? 'Very even lengths' : level > 0.25 ? 'Some variety' : 'Good variety',
        level,
      },
    });

    const openers = sentences.map((s) => s.match(/^[^\p{L}\uE000]*([\p{L}'’]+|\uE000)/u)?.[1]?.toLowerCase() ?? '');
    const repeats = openers.filter((o, i) => i > 0 && o !== '' && o === openers[i - 1]).length;
    parts.push({
      weight: 8,
      signal: {
        label: 'Sentence openers',
        detail: repeats === 0 ? 'No back-to-back repeats' : `${repeats} back-to-back repeat${repeats > 1 ? 's' : ''}`,
        level: clamp(repeats / (sentences.length * 0.4)),
      },
    });
  }

  // Formal papers avoid contractions by convention, so they are not judged on it.
  if (docType !== 'research' && docType !== 'essay') {
    const stiff = CONTRACTIONS.reduce(
      (n, [full]) => n + (masked.match(new RegExp(`\\b${full}\\b`, 'gi'))?.length ?? 0), 0);
    parts.push({
      weight: 5,
      signal: {
        label: 'Stiff wording',
        detail: stiff === 0 ? 'None found' : `${stiff} missing contraction${stiff > 1 ? 's' : ''}`,
        level: clamp(stiff / 3),
      },
    });
  }

  const total = parts.reduce((n, p) => n + p.weight, 0);
  const raw = parts.reduce((n, p) => n + p.weight * p.signal.level, 0);
  return { value: Math.round((raw / total) * 100), words, signals: parts.map((p) => p.signal), phrases };
}
