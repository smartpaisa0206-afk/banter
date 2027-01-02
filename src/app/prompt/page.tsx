'use client';
import { useEffect, useState } from 'react';
import { InfoPageShell } from '@/components/InfoPageShell';
import { Sparkles, Copy, Check, KeyRound, ShieldCheck } from 'lucide-react';

// Prompt Maker: one box, no login, nothing saved on the server.
// Custom provider key is sent only with your request and the server uses
// it once and never stores it. It is kept in this browser only when the
// user explicitly ticks "Remember my key on this device".

const PRESETS = [
  { id: 'banter', label: 'Banter AI (free)', baseUrl: '', model: '' },
  { id: 'apinex', label: 'Apinex (free models)', baseUrl: 'https://api.apinex.bond/v1', model: 'free/gemini-3.8-flash' },
  { id: 'openai', label: 'OpenAI', baseUrl: 'https://api.openai.com/v1', model: 'gpt-4o-mini' },
  { id: 'groq', label: 'Groq', baseUrl: 'https://api.groq.com/openai/v1', model: 'openai/gpt-oss-20b' },
  { id: 'openrouter', label: 'OpenRouter', baseUrl: 'https://openrouter.ai/api/v1', model: 'openai/gpt-oss-20b:free' },
  { id: 'custom', label: 'Custom provider', baseUrl: '', model: '' },
];

export default function PromptPage() {
  const [thought, setThought] = useState('');
  const [mode, setMode] = useState<'prompt' | 'message'>('prompt');
  const [target, setTarget] = useState('any');
  const [language, setLanguage] = useState('auto');
  const [preset, setPreset] = useState('banter');
  const [baseUrl, setBaseUrl] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [model, setModel] = useState('');
  const [result, setResult] = useState('');
  const [tip, setTip] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [fallback, setFallback] = useState(true);
  const [rememberKey, setRememberKey] = useState(false);
  const [source, setSource] = useState('');
  type Saved = { id: number; thought: string; result: string; why: string; mode: string; source: string; at: string };
  const [saved, setSaved] = useState<Saved[]>([]);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('banter-prompt-provider') || 'null');
      if (saved) {
        setPreset(saved.preset || 'banter');
        setBaseUrl(saved.baseUrl || '');
        setModel(saved.model || '');
        if (saved.rememberKey && saved.apiKey) {
          setRememberKey(true);
          setApiKey(saved.apiKey);
        } else if (saved.apiKey) {
          // Keys saved before the opt-in existed: remove the stored copy.
          localStorage.setItem('banter-prompt-provider', JSON.stringify({
            preset: saved.preset || 'banter', baseUrl: saved.baseUrl || '', model: saved.model || '',
          }));
        }
      }
    } catch { /* ignore */ }
    try { setSaved(JSON.parse(localStorage.getItem('banter-saved-prompts') || '[]')); } catch { /* ignore */ }
  }, []);

  function pickPreset(id: string) {
    setPreset(id);
    const p = PRESETS.find((x) => x.id === id);
    if (p && id !== 'custom' && id !== 'banter') {
      setBaseUrl(p.baseUrl);
      setModel(p.model);
    }
  }

  async function run() {
    setError(''); setResult(''); setTip(''); setCopied(false);
    if (thought.trim().length < 3) { setError('Write your thought first, rough is fine.'); return; }
    const useCustom = preset !== 'banter';
    if (useCustom && (!baseUrl.trim() || !apiKey.trim() || !model.trim())) {
      setError('Add base URL, API key and model, or choose Banter AI (free).');
      return;
    }
    try {
      localStorage.setItem('banter-prompt-provider', JSON.stringify({
        preset, baseUrl, model, rememberKey, ...(rememberKey ? { apiKey } : {}),
      }));
    } catch { /* ignore */ }
    setBusy(true);
    try {
      const res = await fetch('/api/prompt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          thought, mode, target, language,
          ...(useCustom ? { custom: { baseUrl, apiKey, model } } : {}), fallback,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setError(data.error || 'Something went wrong. Try again.'); return; }
      if (!data.result) { setError(data.tip || 'Provider did not answer. Check your settings.'); return; }
      setResult(data.result);
      setTip(data.tip || '');
      setSource(data.source || '');
      // Save in this browser only, with the why, so user can reuse and learn.
      const entry = { id: Date.now(), thought, result: data.result, why: data.tip || '', mode, source: data.source || '', at: new Date().toLocaleString() };
      setSaved((prev) => {
        const next = [entry, ...prev].slice(0, 50);
        try { localStorage.setItem('banter-saved-prompts', JSON.stringify(next)); } catch { /* ignore */ }
        return next;
      });
    } catch {
      setError('Network problem. Try again.');
    } finally {
      setBusy(false);
    }
  }

  async function copyResult() {
    await navigator.clipboard.writeText(result).catch(() => {});
    setCopied(true);
  }

  const chip = (active: boolean) =>
    `min-h-[44px] rounded-full px-4 py-2 text-sm font-semibold transition ${active ? 'bg-[#7c5cff] text-white' : 'bg-white/5 text-white/65 hover:bg-white/10'}`;
  const field = 'w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-white placeholder:text-white/30 outline-none focus:border-[#7c5cff]/60';

  return (
    <InfoPageShell
      eyebrow="Prompt Maker"
      title="Rough thought in. Perfect prompt out."
      description="You do not need perfect English or Hindi. Write like you think, Hinglish is fine. Banter makes the prompt, you paste it in ChatGPT, Claude, Gemini, anywhere. No login. Saved only in your browser, never on the server."
    >
      <div className="premium-card space-y-5 p-4 sm:p-6">
        <div className="flex flex-wrap gap-2">
          <button type="button" aria-pressed={mode === 'prompt'} className={chip(mode === 'prompt')} onClick={() => setMode('prompt')}>Make a prompt</button>
          <button type="button" aria-pressed={mode === 'message'} className={chip(mode === 'message')} onClick={() => setMode('message')}>Make a message</button>
        </div>

        <label className="sr-only" htmlFor="prompt-thought">Your rough thought</label>
        <textarea
          id="prompt-thought"
          rows={5}
          className={`${field} min-h-32 resize-y text-base leading-relaxed`}
          placeholder={mode === 'prompt'
            ? 'Example: mujhe apni shop ke liye instagram caption chahiye, sale hai 50% off, hindi english mix me funny style'
            : 'Example: use bolna hai ki mai naraz nahi hu bas thaka hua tha, kal baat karte hai pyaar se'}
          value={thought}
          onChange={(e) => setThought(e.target.value)}
          maxLength={2000}
        />

        <div className="grid gap-3 sm:grid-cols-3">
          <label className="text-xs font-bold uppercase tracking-wider text-muted">
            Paste into
            <select className={`${field} mt-1.5 normal-case tracking-normal`} value={target} onChange={(e) => setTarget(e.target.value)} disabled={mode === 'message'}>
              <option value="any">Any AI</option>
              <option value="chatgpt">ChatGPT</option>
              <option value="claude">Claude</option>
              <option value="gemini">Gemini</option>
              <option value="video">AI video</option>
              <option value="image">AI image</option>
            </select>
          </label>
          <label className="text-xs font-bold uppercase tracking-wider text-muted">
            Language
            <select className={`${field} mt-1.5 normal-case tracking-normal`} value={language} onChange={(e) => setLanguage(e.target.value)}>
              <option value="auto">Auto (match me)</option>
              <option value="hinglish">Hinglish</option>
              <option value="hindi">Hindi</option>
              <option value="english">English</option>
            </select>
          </label>
          <label className="text-xs font-bold uppercase tracking-wider text-muted">
            AI provider
            <select className={`${field} mt-1.5 normal-case tracking-normal`} value={preset} onChange={(e) => pickPreset(e.target.value)}>
              {PRESETS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
            </select>
          </label>
        </div>

        {preset !== 'banter' && (
          <div className="space-y-3 rounded-2xl border border-white/8 bg-white/[0.03] p-4">
            <p className="flex items-center gap-2 text-sm font-bold text-white"><KeyRound size={16} /> Your own provider</p>
            <label className="block"><span className="sr-only">Base URL</span><input className={field} inputMode="url" autoComplete="off" placeholder="Base URL, e.g. https://api.openai.com/v1" value={baseUrl} onChange={(e) => setBaseUrl(e.target.value)} /></label>
            <label className="block"><span className="sr-only">API key</span><input className={field} placeholder="API key" type="password" autoComplete="off" value={apiKey} onChange={(e) => setApiKey(e.target.value)} /></label>
            <label className="block"><span className="sr-only">Model name</span><input className={field} autoComplete="off" placeholder="Model name, e.g. gpt-4o-mini" value={model} onChange={(e) => setModel(e.target.value)} /></label>
            <label className="flex min-h-[44px] items-center gap-2 text-sm text-white/80">
              <input type="checkbox" className="h-5 w-5 shrink-0" checked={fallback} onChange={(e) => setFallback(e.target.checked)} />
              Fallback: if my provider fails, Banter AI answers instead of an error
            </label>
            <label className="flex min-h-[44px] items-center gap-2 text-sm text-white/80">
              <input type="checkbox" className="h-5 w-5 shrink-0" checked={rememberKey} onChange={(e) => {
                setRememberKey(e.target.checked);
                if (!e.target.checked) {
                  try {
                    const saved = JSON.parse(localStorage.getItem('banter-prompt-provider') || 'null');
                    if (saved) localStorage.setItem('banter-prompt-provider', JSON.stringify({
                      preset: saved.preset, baseUrl: saved.baseUrl, model: saved.model,
                    }));
                  } catch { /* ignore */ }
                }
              }} />
              Remember my key on this device (off = key is never stored)
            </label>
            <p className="flex items-start gap-2 text-xs text-muted">
              <ShieldCheck size={14} className="mt-0.5 shrink-0" />
              Your key is sent only with your request, used once, never saved on Banter server. It stays on this device only if you tick remember above.
            </p>
          </div>
        )}

        {error && <p role="alert" className="break-words rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-200">{error}</p>}

        <button type="button" className="btn btn-premium min-h-[52px] w-full rounded-full px-6 py-4 text-base disabled:opacity-60" onClick={run} disabled={busy} aria-busy={busy}>
          <Sparkles size={16} /> {busy ? 'Making it perfect…' : mode === 'prompt' ? 'Make my prompt' : 'Make my message'}
        </button>

        {result && (
          <div aria-live="polite" className="space-y-3 rounded-2xl border border-[#7c5cff]/30 bg-[#7c5cff]/8 p-4 sm:p-5">
            <p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed text-white">{result}</p>
            {tip && <p className="text-sm text-muted"><b>Why:</b> {tip}</p>}
            {source.startsWith('fallback') && <p className="text-xs text-amber-200">Your provider did not answer, so fallback answered.</p>}
            <button type="button" aria-live="polite" className="btn btn-ghost min-h-[44px] rounded-full px-5 py-2.5 text-sm" onClick={copyResult}>
              {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
        )}
      </div>

      {saved.length > 0 && (
        <div className="premium-card mt-6 space-y-4 p-4 sm:p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-black text-white">Saved prompts</h2>
            <button type="button" className="inline-flex min-h-[44px] items-center px-2 text-sm text-muted hover:text-white" onClick={() => { setSaved([]); try { localStorage.removeItem('banter-saved-prompts'); } catch { /* ignore */ } }}>Clear all</button>
          </div>
          <p className="text-xs text-muted">Saved only in this browser, never on Banter server. Why = why this wording works.</p>
          {saved.map((s) => (
            <div key={s.id} className="space-y-2 rounded-2xl border border-white/8 bg-white/[0.03] p-4">
              <p className="text-xs text-muted">{s.at} · {s.mode} · {s.source}</p>
              <p className="break-words text-sm text-white/60">You: {s.thought}</p>
              <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-white">{s.result}</p>
              {s.why && <p className="text-sm text-muted"><b>Why:</b> {s.why}</p>}
              <div className="flex flex-wrap gap-2">
                <button type="button" className="btn btn-ghost min-h-[44px] rounded-full px-4 py-1.5 text-xs" onClick={() => navigator.clipboard.writeText(s.result).catch(() => {})}>Copy</button>
                <button type="button" className="btn btn-ghost min-h-[44px] rounded-full px-4 py-1.5 text-xs" onClick={() => { setThought(s.thought); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Reuse thought</button>
                <button type="button" className="btn btn-ghost min-h-[44px] rounded-full px-4 py-1.5 text-xs" onClick={() => setSaved((prev) => { const next = prev.filter((x) => x.id !== s.id); try { localStorage.setItem('banter-saved-prompts', JSON.stringify(next)); } catch { /* ignore */ } return next; })}>Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </InfoPageShell>
  );
}
