import { useState } from 'react';
import type { GenericSentence } from '../lib/review';

interface Props {
  items: GenericSentence[];
  onApply: (sentence: string, detail: string, how: 'replace' | 'after') => void;
}

function Item({ item, onApply }: { item: GenericSentence; onApply: Props['onApply'] }) {
  const [detail, setDetail] = useState('');
  const empty = !detail.trim();
  return (
    <li>
      <blockquote>{item.sentence}</blockquote>
      <label>
        <span>{item.question}</span>
        <textarea rows={2} value={detail} placeholder="Answer in your own words" onChange={(e) => setDetail(e.target.value)} />
      </label>
      <div className="actions">
        <button type="button" disabled={empty} onClick={() => onApply(item.sentence, detail, 'after')}>Add after it</button>
        <button type="button" disabled={empty} onClick={() => onApply(item.sentence, detail, 'replace')}>Replace it</button>
      </div>
    </li>
  );
}

export function PersonalPanel({ items, onApply }: Props) {
  const [showAll, setShowAll] = useState(false);
  const shown = showAll ? items : items.slice(0, 3);
  return (
    <section className="personal" aria-label="Make it yours">
      <h3>Make it yours</h3>
      {items.length === 0 ? (
        <p className="muted">Every full sentence has a specific detail in it.</p>
      ) : (
        <>
          <p className="muted">
            {items.length === 1 ? 'This sentence' : `These ${items.length} sentences`} could be in anyone's text. Answer with something true, and type it yourself: text written by AI is still flagged, even with details in it.
          </p>
          <ul>
            {shown.map((item) => <Item key={item.sentence} item={item} onApply={onApply} />)}
          </ul>
          {items.length > 3 && (
            <button type="button" className="quiet" onClick={() => setShowAll(!showAll)}>
              {showAll ? 'Show fewer' : `Show ${items.length - 3} more`}
            </button>
          )}
        </>
      )}
    </section>
  );
}
