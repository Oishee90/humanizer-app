const ABBREVIATION =
  /(?:\b(?:Mr|Mrs|Ms|Dr|Prof|Sr|Jr|St|vs|etc|Fig|Eq|No|Vol|pp|al|approx|Inc|Ltd)|\b[A-Z]|e\.g|i\.e|a\.m|p\.m)\.$/;

/** Splits one line of prose into sentences, keeping abbreviations and initials intact. */
export function splitSentences(line: string): string[] {
  const out: string[] = [];
  let start = 0;
  const boundary = /[.!?]["'”’)\]]*\s+(?=["'“‘([]?[A-Z0-9\uE000])/g;
  for (let m = boundary.exec(line); m; m = boundary.exec(line)) {
    const end = m.index + m[0].length;
    const sentence = line.slice(start, end).trim();
    if (ABBREVIATION.test(sentence)) continue;
    out.push(sentence);
    start = end;
  }
  const rest = line.slice(start).trim();
  if (rest) out.push(rest);
  return out;
}

export const countWords = (text: string): number =>
  text.match(/[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*/gu)?.length ?? 0;

/** Prose lines only: list items and headings (no closing punctuation) are skipped. */
export const isProse = (line: string): boolean =>
  !/^\s*(?:[-*•#>]|\d+[.)])\s/.test(line) && /[.!?]["'”’)\]]*\s*$/.test(line);

export const capitalize = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * Hides text that must never be reworded (quotations, links, email addresses,
 * citations, [placeholders]) behind tokens, and returns a function to restore it.
 */
export function protect(text: string): { masked: string; restore: (s: string) => string } {
  const saved: string[] = [];
  const pattern =
    /https?:\/\/[^\s)]+[^\s).,;]|[\w.+-]+@[\w-]+(?:\.[\w-]+)+|“[^”\n]*”|"[^"\n]*"|`[^`\n]*`|\[[^\]\n]*\]|\([^()\n]*\b(?:1[5-9]|20)\d{2}[a-z]?\b[^()\n]*\)/g;
  const masked = text.replace(pattern, (m) => `\uE000${saved.push(m) - 1}\uE001`);
  const restore = (s: string): string => {
    let out = s;
    // Protected spans can nest (a citation inside a quote), so unwrap until none are left.
    while (/\uE000\d+\uE001/.test(out)) {
      out = out.replace(/\uE000(\d+)\uE001/g, (_, i: string) => saved[Number(i)] ?? '');
    }
    return out;
  };
  return { masked, restore };
}
