import { useMemo, useRef, useState } from 'react';
import { AiSettings } from './components/AiSettings';
import { Logo } from './components/Logo';
import { ScoreCard } from './components/ScoreCard';
import { Segmented } from './components/Segmented';
import { draftWithClaude, rewriteWithClaude } from './lib/claude';
import { createDraft, FIELDS, type Values } from './lib/drafts';
import { humanize } from './lib/humanize';
import { hasOnlineAi, rewriteOnline } from './lib/onlineAi';
import { scoreText } from './lib/score';
import { countWords } from './lib/text';
import { DEFAULT_TONE, DOC_LABELS, type DocType, type Strength, type Tone } from './lib/types';

const KEY_STORAGE = 'humanizer.key';
const SAMPLE = `In today's fast-paced world, remote work plays a crucial role in shaping how individuals collaborate. Moreover, it is important to note that numerous companies utilize digital tools in order to facilitate communication. Furthermore, remote work has the ability to improve focus, and it does not require a daily commute, which saves employees several hours every week. Additionally, teams can leverage a wide range of platforms to stay connected. In conclusion, remote work is a testament to how technology can transform the workplace.`;

const DETECTORS = [
  { name: 'Paperpal', url: 'https://paperpal.com/tools/ai-detector' },
  { name: 'Winston AI', url: 'https://gowinston.ai/' },
  { name: 'QuillBot', url: 'https://quillbot.com/ai-content-detector' },
];

const wordLabel = (n: number): string => `${n} ${n === 1 ? 'word' : 'words'}`;

function readKey(): string {
  try {
    return sessionStorage.getItem(KEY_STORAGE) ?? '';
  } catch {
    return '';
  }
}

export function App() {
  const [docType, setDocType] = useState<DocType>('email');
  const [mode, setMode] = useState<'draft' | 'text'>('text');
  const [values, setValues] = useState<Values>({});
  const [text, setText] = useState('');
  const [tone, setTone] = useState<Tone>(DEFAULT_TONE.email);
  const [strength, setStrength] = useState<Strength>('full');
  const [voice, setVoice] = useState('');
  const [result, setResult] = useState('');
  const [original, setOriginal] = useState('');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<'draft' | 'rewrite' | null>(null);
  const [apiKey, setApiKey] = useState(readKey);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const request = useRef<AbortController | null>(null);
  const resultPanel = useRef<HTMLElement>(null);

  const before = useMemo(() => scoreText(original, docType), [original, docType]);
  const after = useMemo(() => scoreText(result, docType), [result, docType]);
  const usesOnlineAi = !apiKey && hasOnlineAi && strength === 'full';
  const fields = FIELDS[docType];
  const canDraft = fields.every((f) => !f.required || values[f.id]?.trim());

  const changeType = (next: DocType) => {
    setDocType(next);
    setTone(DEFAULT_TONE[next]);
    setError('');
  };

  const saveKey = (key: string) => {
    setApiKey(key);
    setSettingsOpen(false);
    try {
      if (key) sessionStorage.setItem(KEY_STORAGE, key);
      else sessionStorage.removeItem(KEY_STORAGE);
    } catch {
      // Storage can be blocked; the key then lasts until the page is closed.
    }
  };

  const withAi = async (kind: 'draft' | 'rewrite', job: (signal: AbortSignal) => Promise<void>) => {
    const controller = new AbortController();
    request.current = controller;
    setBusy(kind);
    try {
      await job(controller.signal);
    } catch (e) {
      if (controller.signal.aborted) setStatus('Stopped');
      else setError(e instanceof Error ? e.message : 'Something went wrong. Try again.');
    } finally {
      setBusy(null);
      request.current = null;
    }
  };

  const makeDraft = async () => {
    setError('');
    setStatus('');
    if (!apiKey) {
      setText(createDraft(docType, values));
      setMode('text');
      return;
    }
    setMode('text');
    setText('');
    await withAi('draft', async (signal) => {
      setText(await draftWithClaude(apiKey, docType, values, setText, signal));
    });
  };

  const rewrite = async () => {
    setError('');
    setStatus('');
    setOriginal(text);
    const options = { docType, tone, strength };
    if (apiKey) {
      setResult('');
      await withAi('rewrite', async (signal) => {
        setResult(await rewriteWithClaude(apiKey, text, options, voice, setResult, signal));
        setStatus('Rewritten with Claude');
      });
    } else if (usesOnlineAi) {
      setResult('');
      await withAi('rewrite', async (signal) => {
        const out = await rewriteOnline(text, options, setResult, setStatus, signal);
        setResult(out.text);
        setStatus(out.kept === 0 ? 'Rewritten with AI'
          : `Rewritten with AI. ${out.kept} ${out.kept === 1 ? 'paragraph' : 'paragraphs'} only lightly edited to keep the facts right.`);
      });
    } else {
      const out = humanize(text, options);
      setResult(out.text);
      setStatus(out.changes === 0 ? 'No changes needed' : `${out.changes} ${out.changes === 1 ? 'edit' : 'edits'} made`);
    }
    if (window.matchMedia('(max-width: 860px)').matches) {
      const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      resultPanel.current?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
    }
  };

  const copy = async (message = 'Copied') => {
    try {
      await navigator.clipboard.writeText(result);
      setStatus(message);
    } catch {
      setError('Your browser blocked copying. Select the text and copy it yourself.');
    }
  };

  const download = () => {
    const url = URL.createObjectURL(new Blob([result], { type: 'text/plain;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `${DOC_LABELS[docType].toLowerCase().replace(' ', '-')}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <header className="band">
        <div className="wrap">
          <div className="top">
            <span className="brand"><Logo />Plainly</span>
            <a href="https://github.com/Oishee90/humanizer-app" target="_blank" rel="noreferrer">Source code</a>
          </div>
          <h1>Make stiff writing sound natural</h1>
          <p>Paste your text and get it back in simple, everyday English.</p>
        </div>
      </header>

      <main className="wrap">
        <div className="workspace">
        <Segmented
          label="Document type"
          className="types"
          value={docType}
          disabled={busy !== null}
          onChange={changeType}
          options={(Object.keys(DOC_LABELS) as DocType[]).map((id) => ({ id, label: DOC_LABELS[id] }))}
        />

        <div className="grid">
          <section className="panel" aria-label="Your text">
            <div className="bar">
              <Segmented
                label="Start from"
                value={mode}
                disabled={busy !== null}
                onChange={setMode}
                options={[{ id: 'text', label: 'Paste text' }, { id: 'draft', label: 'Write a draft' }]}
              />
              {mode === 'text' && <span className="count">{wordLabel(countWords(text))}</span>}
            </div>

            {mode === 'draft' ? (
              <form
                className="form"
                onSubmit={(e) => {
                  e.preventDefault();
                  void makeDraft();
                }}
              >
                {fields.map((f) => {
                  const props = {
                    value: values[f.id] ?? '',
                    placeholder: f.placeholder,
                    required: f.required,
                    onChange: (e: { target: { value: string } }) => setValues((v) => ({ ...v, [f.id]: e.target.value })),
                  };
                  return (
                    <label key={f.id} className={f.multiline ? 'wide' : undefined}>
                      <span>{f.label}{!f.required && <em> (optional)</em>}</span>
                      {f.multiline ? <textarea rows={5} {...props} /> : <input type="text" {...props} />}
                    </label>
                  );
                })}
                <button className="primary wide" disabled={!canDraft || busy !== null}>Create draft</button>
              </form>
            ) : (
              <>
                <textarea
                  className="editor"
                  aria-label="Text to rewrite"
                  placeholder={busy === 'draft' ? 'Writing your draft…' : 'Paste or type your text here'}
                  value={text}
                  readOnly={busy !== null}
                  onChange={(e) => setText(e.target.value)}
                />
                {!text && !busy && (
                  <button type="button" className="quiet" onClick={() => setText(SAMPLE)}>Try a sample</button>
                )}
                {busy ? (
                  <button type="button" className="primary" onClick={() => request.current?.abort()}>Stop</button>
                ) : (
                  <button type="button" className="primary" disabled={!text.trim()} onClick={() => void rewrite()}>
                    Humanize
                  </button>
                )}
                <p className="engine">
                  {apiKey ? 'Claude Opus rewrites the whole text.'
                    : usesOnlineAi ? 'Free AI rewrites the whole text. No account or key needed.'
                    : 'Only stock words are swapped.'}
                </p>
                <details className="more">
                  <summary>More options</summary>
                  <div className="options">
                    <label>
                      <span>Tone</span>
                      <select value={tone} disabled={busy !== null} onChange={(e) => setTone(e.target.value as Tone)}>
                        <option value="casual">Casual</option>
                        <option value="neutral">Neutral</option>
                        <option value="formal">Formal</option>
                      </select>
                    </label>
                    <label>
                      <span>How much to change</span>
                      <select value={strength} disabled={busy !== null} onChange={(e) => setStrength(e.target.value as Strength)}>
                        <option value="light">Just stock words</option>
                        <option value="full">Rewrite everything</option>
                      </select>
                    </label>
                  </div>
                  {apiKey && (
                    <label>
                      <span>Match my style</span>
                      <textarea rows={3} value={voice} disabled={busy !== null} placeholder="Paste something you wrote yourself" onChange={(e) => setVoice(e.target.value)} />
                    </label>
                  )}
                  <button type="button" className="link" disabled={busy !== null} onClick={() => setSettingsOpen(true)}>
                    {apiKey ? 'Change or remove Claude key' : 'Use Claude instead (paid, needs a key)'}
                  </button>
                </details>
              </>
            )}
            {error && <p className="error" role="alert">{error}</p>}
          </section>

          <section className="panel" aria-label="Result" ref={resultPanel}>
            <div className="bar">
              <h2>Result</h2>
              <span className="count" role="status">
                {status || (result ? wordLabel(after.words) : '')}
              </span>
            </div>
            {result || busy === 'rewrite' ? (
              <>
                <textarea
                  className="editor"
                  aria-label="Rewritten text"
                  placeholder="Rewriting…"
                  value={result}
                  readOnly={busy !== null}
                  onChange={(e) => {
                    setResult(e.target.value);
                    setStatus('');
                  }}
                />
                <div className="actions">
                  <button type="button" className="primary" disabled={!result || busy !== null} onClick={() => void copy()}>Copy</button>
                  <button type="button" disabled={!result} onClick={download}>Download</button>
                </div>
                {busy !== 'rewrite' && result && (
                  <>
                    <ScoreCard before={before} after={after} />
                    <div className="detectors">
                      <p>Check it in a detector. Your text is copied, so just paste it there.</p>
                      <div>
                        {DETECTORS.map((d) => (
                          <a key={d.name} href={d.url} target="_blank" rel="noreferrer"
                            onClick={() => void copy(`Copied, ready to paste into ${d.name}`)}>
                            {d.name}
                          </a>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </>
            ) : (
              <div className="empty">
                <p>Your rewritten text will show here.</p>
                <dl>
                  <dt>Before</dt>
                  <dd>It is important to note that numerous companies utilize digital tools in order to facilitate communication.</dd>
                  <dt>After</dt>
                  <dd>Lots of companies use digital tools to make communication easier.</dd>
                </dl>
              </div>
            )}
          </section>
        </div>
        </div>

        <ul className="facts">
          <li><strong>Checks your facts</strong>If a rewrite loses a number, quote, link or citation, it is thrown away.</li>
          <li><strong>Fits what you write</strong>Emails, cover letters, essays, research papers and short paragraphs.</li>
          <li><strong>Free, with no sign-up</strong>Everyone shares a daily limit that resets at midnight UTC.</li>
        </ul>
      </main>

      <footer className="wrap">
        {apiKey
          ? 'Your text is sent from this browser to Anthropic when you create a draft or humanize.'
          : usesOnlineAi ? 'Your text is sent to an AI model on Cloudflare when you humanize. This app does not store it. Built with Llama.'
          : 'Your text stays in this browser. Nothing is uploaded.'}
      </footer>

      {settingsOpen && <AiSettings current={apiKey} onSave={saveKey} onClose={() => setSettingsOpen(false)} />}
    </>
  );
}
