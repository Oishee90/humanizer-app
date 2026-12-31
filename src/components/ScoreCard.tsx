import { MIN_WORDS, type Score } from '../lib/score';

const verdict = (n: number): string =>
  n <= 20 ? 'Reads naturally' : n <= 45 ? 'Some machine-like patterns' : 'Many machine-like patterns';
const tier = (n: number): string => (n <= 20 ? 'good' : n <= 45 ? 'fair' : 'poor');

export function ScoreCard({ before, after }: { before: Score; after: Score }) {
  if (after.value === null) {
    return <p className="note">Add at least {MIN_WORDS} words to get a pattern score.</p>;
  }
  return (
    <div className="score">
      <div className="headline">
        <strong className={tier(after.value)}>{after.value}%</strong>
        <div>
          <p>{verdict(after.value)}</p>
          {before.value !== null && <p className="muted">Original text: {before.value}%</p>}
        </div>
      </div>
      <ul>
        {after.signals.map((s) => (
          <li key={s.label}>
            <span>{s.label}</span>
            <span className="muted">{s.detail}</span>
            <meter min={0} max={1} low={0.25} high={0.6} optimum={0} value={s.level} aria-label={s.label} />
          </li>
        ))}
      </ul>
      {after.phrases.length > 0 && (
        <p className="muted">Still in the text: {[...new Set(after.phrases.map((p) => p.toLowerCase()))].join(', ')}</p>
      )}
      <p className="note">
        This is our own pattern estimate, lower is better. GPTZero, Turnitin and others work differently and can give a very different number.
      </p>
    </div>
  );
}
