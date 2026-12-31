import { useEffect, useRef, useState } from 'react';

interface Props {
  current: string;
  onSave: (key: string) => void;
  onClose: () => void;
}

export function AiSettings({ current, onSave, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [key, setKey] = useState(current);

  useEffect(() => {
    const el = dialog.current;
    if (el && !el.open) el.showModal();
  }, []);

  return (
    <dialog ref={dialog} onClose={onClose} aria-labelledby="ai-title">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSave(key.trim());
        }}
      >
        <h2 id="ai-title">Turn on AI rewrite</h2>
        <p>
          Claude Opus, a strong AI model, rewrites the whole text instead of swapping words.
          The result reads better, but some AI detectors can still flag it. It needs an Anthropic API key.
          Anthropic charges your account for what you use.
        </p>
        <p>
          <a href="https://platform.claude.com/settings/keys" target="_blank" rel="noreferrer">Get a key</a>, then paste it here.
        </p>
        <label>
          <span>API key</span>
          <input type="password" autoComplete="off" spellCheck={false} placeholder="sk-ant-…" value={key} onChange={(e) => setKey(e.target.value)} />
        </label>
        <p className="muted">The key is kept in this tab only and is cleared when you close it.</p>
        <div className="actions">
          <button className="primary" disabled={!key.trim()}>Save key</button>
          {current && <button type="button" onClick={() => onSave('')}>Remove key</button>}
          <button type="button" onClick={() => dialog.current?.close()}>Cancel</button>
        </div>
      </form>
    </dialog>
  );
}
