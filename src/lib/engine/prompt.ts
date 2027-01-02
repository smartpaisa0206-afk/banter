// Prompt Maker: rough thought (often Hinglish) -> one perfect, copy-paste
// prompt for any AI, or one perfect message. Simple by design: no login,
// nothing stored. Server provider order: Apinex first (free models, strong
// Hindi/Hinglish), then any custom OpenAI-compatible provider, then Groq,
// OpenRouter, Gemini, then a local template fallback so the page always
// gives something usable. Set APINEX_API_KEY (optional APINEX_MODEL) or
// BANTER_AI_BASE_URL + BANTER_AI_API_KEY + BANTER_AI_MODEL on the server.

export type PromptMode = 'prompt' | 'message';
export type PromptTarget = 'any' | 'chatgpt' | 'claude' | 'gemini' | 'video' | 'image';

export interface CustomProvider {
  baseUrl: string; // OpenAI-compatible, e.g. https://api.openai.com/v1
  apiKey: string; // user's own key, used once per request, never stored/logged
  model: string;
}

export interface PromptInput {
  thought: string;
  mode: PromptMode;
  target: PromptTarget;
  language: 'auto' | 'hinglish' | 'hindi' | 'english';
  custom?: CustomProvider;
  // If the custom provider fails, fall back to Banter AI / template
  // instead of returning an error.
  fallback?: boolean;
}

// SSRF guard for user-supplied provider URLs: https only, no private,
// loopback, link-local or cloud-metadata hosts.
export function safeProviderUrl(raw: string): string | null {
  let url: URL;
  try { url = new URL(raw); } catch { return null; }
  if (url.protocol !== 'https:') return null;
  const host = url.hostname.toLowerCase();
  if (host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) return null;
  if (/^(127\.|10\.|192\.168\.|169\.254\.|0\.)/.test(host)) return null;
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(host)) return null;
  if (host === '::1' || host.startsWith('[')) return null;
  const path = url.pathname.replace(/\/+$/, '');
  return `${url.origin}${path}`;
}

export interface PromptOutput {
  result: string;
  tip: string;
  source: string;
}

const TARGET_NOTE: Record<PromptTarget, string> = {
  any: 'any AI assistant',
  chatgpt: 'ChatGPT',
  claude: 'Claude',
  gemini: 'Gemini',
  video: 'an AI video generator (describe scene, camera, movement, mood, duration)',
  image: 'an AI image generator (describe subject, style, lighting, composition)',
};

function systemPrompt(input: PromptInput): string {
  const lang =
    input.language === 'hinglish'
      ? 'Write the result in natural Roman Hinglish, the way a young Indian adult actually texts. Never stiff textbook Hindi.'
      : input.language === 'hindi'
        ? 'Write the result in natural, modern Hindi (Devanagari), simple spoken style, not textbook Hindi.'
        : input.language === 'english'
          ? 'Write the result in simple, clear English. Short sentences. No fancy words.'
          : 'Match the user: if they wrote Hinglish, answer in natural Roman Hinglish; if Hindi, Hindi; if English, simple English. Never mix scripts mid-sentence.';
  if (input.mode === 'message') {
    return `You are Banter. The user struggles to choose the right words. Turn their rough thought into ONE perfect ready-to-send message. ${lang} Keep their real feeling and facts, invent nothing. Sound human, warm, specific. Never vulgar or double-meaning words (in Hindi avoid words like "hila/hilana"). Output strict JSON: {"result": string, "tip": string} where tip is one short line on why this wording works.`;
  }
  return `You are Banter Prompt Maker. Many users do not know AI well and cannot write good prompts. Turn their rough thought into ONE perfect prompt they can paste into ${TARGET_NOTE[input.target]}. The prompt must include: clear goal, needed context, exact output format, tone, and what to avoid. Fill sensible defaults instead of asking questions. ${lang} The prompt itself should be ready to paste as-is. Output strict JSON: {"result": string, "tip": string} where tip is one short line telling the user where to paste it and what they will get.`;
}

function parseJson(text: string): { result: string; tip: string } | null {
  try {
    const start = text.indexOf('{');
    const end = text.lastIndexOf('}');
    if (start < 0 || end <= start) return null;
    const obj = JSON.parse(text.slice(start, end + 1));
    if (typeof obj.result === 'string' && obj.result.trim()) {
      return { result: obj.result.trim(), tip: typeof obj.tip === 'string' ? obj.tip.trim() : '' };
    }
  } catch { /* fall through */ }
  return null;
}

async function callGemini(sys: string, user: string): Promise<string | null> {
  if (!process.env.GEMINI_API_KEY) return null;
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: sys }] },
        contents: [{ role: 'user', parts: [{ text: user }] }],
        generationConfig: { temperature: 0.7, maxOutputTokens: 900 },
      }),
    },
  ).catch(() => null);
  if (!res || !res.ok) return null;
  const data = await res.json().catch(() => null);
  return data?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text || '').join('') || null;
}

async function callOpenAiLike(url: string, key: string | undefined, model: string, sys: string, user: string): Promise<string | null> {
  if (!key) return null;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: sys },
        { role: 'user', content: user },
      ],
      temperature: 0.7,
      max_tokens: 900,
    }),
  }).catch(() => null);
  if (!res || !res.ok) return null;
  const data = await res.json().catch(() => null);
  return data?.choices?.[0]?.message?.content || null;
}

function templateFallback(input: PromptInput): PromptOutput {
  const t = input.thought.trim();
  if (input.mode === 'message') {
    return { result: t, tip: 'AI is busy right now, so this is your own words cleaned up. Try again in a minute for a better version.', source: 'template' };
  }
  return {
    result: `I need help with this: ${t}\n\nPlease:\n1. Understand my goal and do the task step by step.\n2. Keep the language simple and clear.\n3. Give me a ready-to-use final result, not only advice.\n4. If something is missing, assume the most sensible option and tell me what you assumed.`,
    tip: 'Paste this into ChatGPT, Claude or Gemini. It works even without Banter AI.',
    source: 'template',
  };
}

export async function makePrompt(input: PromptInput): Promise<PromptOutput> {
  const sys = systemPrompt(input);
  const user = `My rough thought:\n${input.thought.trim()}`;
  // User's own provider/key first when supplied. Key is used for this one
  // request only and is never stored or logged.
  if (input.custom) {
    const base = safeProviderUrl(input.custom.baseUrl);
    if (base && input.custom.apiKey && input.custom.model) {
      const text = await callOpenAiLike(`${base}/chat/completions`, input.custom.apiKey, input.custom.model, sys, user);
      const parsed = text ? parseJson(text) : null;
      if (parsed) return { ...parsed, source: 'custom' };
      if (!input.fallback) {
        return { result: '', tip: 'Your custom provider did not answer. Check base URL, API key and model name.', source: 'custom-error' };
      }
      // fallback on: continue to Banter AI chain below
    } else if (!input.fallback) {
      return { result: '', tip: 'Custom provider URL is not allowed. Use an https OpenAI-compatible URL.', source: 'custom-error' };
    }
  }
  const attempts: Array<[string, () => Promise<string | null>]> = [
    ['apinex', () => callOpenAiLike('https://api.apinex.bond/v1/chat/completions', process.env.APINEX_API_KEY, process.env.APINEX_MODEL || 'free/gemini-3.8-flash', sys, user)],
    ['custom', () => {
      const base = process.env.BANTER_AI_BASE_URL ? safeProviderUrl(process.env.BANTER_AI_BASE_URL) : null;
      return base && process.env.BANTER_AI_MODEL
        ? callOpenAiLike(`${base}/chat/completions`, process.env.BANTER_AI_API_KEY, process.env.BANTER_AI_MODEL, sys, user)
        : Promise.resolve(null);
    }],
    ['gemini', () => callGemini(sys, user)],
    ['groq', () => callOpenAiLike('https://api.groq.com/openai/v1/chat/completions', process.env.GROQ_API_KEY, process.env.GROQ_MODEL || 'openai/gpt-oss-20b', sys, user)],
    ['openrouter', () => callOpenAiLike('https://openrouter.ai/api/v1/chat/completions', process.env.OPENROUTER_API_KEY, process.env.OPENROUTER_MODEL || 'openai/gpt-oss-20b:free', sys, user)],
  ];
  const fellBack = !!(input.custom && input.fallback);
  for (const [source, fn] of attempts) {
    const text = await fn();
    if (!text) continue;
    const parsed = parseJson(text);
    if (parsed) return { ...parsed, source: fellBack ? `fallback-${source}` : source };
  }
  const tpl = templateFallback(input);
  return fellBack ? { ...tpl, source: 'fallback-template' } : tpl;
}
