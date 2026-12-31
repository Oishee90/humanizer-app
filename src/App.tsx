import { useMemo, useRef, useState } from 'react';
import { AiSettings } from './components/AiSettings';
import { PersonalPanel } from './components/PersonalPanel';
import { ScoreCard } from './components/ScoreCard';
import { Segmented } from './components/Segmented';
import { draftWithClaude, rewriteWithClaude } from './lib/claude';
import { createDraft, FIELDS, type Values } from './lib/drafts';
import { humanize } from './lib/humanize';
import { applyDetail, findGeneric } from './lib/review';
import { scoreText } from './lib/score';
import { countWords } from './lib/text';
import { DEFAULT_TONE, DOC_LABELS, type DocType, type Strength, type Tone } from './lib/types';

const KEY_STORAGE = 'humanizer.key';
const SAMPLE = `In today's fast-paced world, remote work plays a crucial role in shaping how individuals collaborate. Moreover, it is important to note that numerous companies utilize digital tools in order to facilitate communication. Furthermore, remote work has the ability to improve focus, and it does not require a daily commute, which saves employees several hours every week. Additionally, teams can leverage a wide range of platforms to stay connected. In conclusion, remote work is a testament to how technology can transform the workplace.`;

const DETECTORS = [
  { name: 'GPTZero', url: 'https://gptzero.me/' },
  { name: 'ZeroGPT', url: 'https://www.zerogpt.com/' },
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
  const [mode, setMode] = useState<'draft' | 'text'>('draft');
  const [values, setValues] = useState<Values>({});
  const [text, setText] = useState('');
  const [tone, setTone] = useState<Tone>(DEFAULT_TONE.email);
  const [strength, setStrength] = useState<Strength>('full');
  const [details, setDetails] = useState('');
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
  const generic = useMemo(() => findGeneric(result, docType), [result, docType]);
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

  const withClaude = async (kind: 'draft' | 'rewrite', job: (signal: AbortSignal) => Promise<void>) => {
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
    await withClaude('draft', async (signal) => {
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
      await withClaude('rewrite', async (signal) => {
        setResult(await rewriteWithClaude(apiKey, text, options, { details, voice }, setResult, signal));
        setStatus('Rewritten with Claude');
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
      <header className="top">
        <h1>Humanizer</h1>
        <button type="button" className="quiet" onClick={() => setSettingsOpen(true)}>
          {apiKey ? 'Claude AI is on' : 'Use Claude AI'}
        </button>
      </header>

      <main>
        <p className="lede">Clear out the filler, then put yourself in it.</p>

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
                options={[{ id: 'draft', label: 'Write a draft' }, { id: 'text', label: 'Paste text' }]}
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
                <div className="options">
                  <label>
                    <span>Tone</span>
                    <select value={tone} onChange={(e) => setTone(e.target.value as Tone)}>
                      <option value="casual">Casual</option>
                      <option value="neutral">Neutral</option>
                      <option value="formal">Formal</option>
                    </select>
                  </label>
                  <label>
                    <span>Rewrite</span>
                    <select value={strength} onChange={(e) => setStrength(e.target.value as Strength)}>
                      <option value="light">Words only</option>
                      <option value="full">Full rewrite</option>
                    </select>
                  </label>
                  {!text && !busy && (
                    <button type="button" className="quiet" onClick={() => setText(SAMPLE)}>Try a sample</button>
                  )}
                </div>
                {apiKey && (
                  <div className="personal-inputs">
                    <label>
                      <span>Your own details (optional)</span>
                      <textarea rows={3} value={details} placeholder="True facts, examples and opinions to work in" onChange={(e) => setDetails(e.target.value)} />
                    </label>
                    <label>
                      <span>Something you wrote before (optional)</span>
                      <textarea rows={3} value={voice} placeholder="Claude will follow this style" onChange={(e) => setVoice(e.target.value)} />
                    </label>
                  </div>
                )}
                {busy ? (
                  <button type="button" className="primary" onClick={() => request.current?.abort()}>Stop</button>
                ) : (
                  <button type="button" className="primary" disabled={!text.trim()} onClick={() => void rewrite()}>
                    Humanize
                  </button>
                )}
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
                  <button type="button" disabled={!result} onClick={() => void copy()}>Copy</button>
                  <button type="button" disabled={!result} onClick={download}>Download</button>
                </div>
                {busy !== 'rewrite' && result && (
                  <>
                    <PersonalPanel
                      items={generic}
                      onApply={(sentence, detail, how) => {
                        setResult(applyDetail(result, sentence, detail, how));
                        setStatus('Your words were added');
                      }}
                    />
                    <ScoreCard before={before} after={after} />
                    <div className="detectors">
                      <p>Test it in a real detector. Your text is copied, so just paste it there.</p>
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
              <p className="empty">Your rewritten text and its pattern score will show here.</p>
            )}
          </section>
        </div>
      </main>

      <footer>
        {apiKey
          ? 'Your text is sent from this browser to Anthropic when you create a draft or humanize.'
          : 'Your text stays in this browser. Nothing is uploaded.'}
      </footer>

      {settingsOpen && <AiSettings current={apiKey} onSave={saveKey} onClose={() => setSettingsOpen(false)} />}
    </>
  );
}
