import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { makePrompt } from '@/lib/engine/prompt';
import { rateLimit, rateLimitDb, clientIp } from '@/lib/rateLimit';
import { generationBlocked } from '@/lib/settings';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Prompt Maker is open without login on purpose: one box, no long steps.
// Nothing is stored. Abuse is capped per IP (memory + DB backed).
const schema = z.object({
  thought: z.string().trim().min(3).max(2000),
  mode: z.enum(['prompt', 'message']).default('prompt'),
  target: z.enum(['any', 'chatgpt', 'claude', 'gemini', 'video', 'image']).default('any'),
  language: z.enum(['auto', 'hinglish', 'hindi', 'english']).default('auto'),
  // User's own provider (BYOK). Key passes through for one request only,
  // never stored or logged.
  custom: z.object({
    baseUrl: z.string().trim().min(8).max(300),
    apiKey: z.string().trim().min(8).max(300),
    model: z.string().trim().min(1).max(120),
  }).optional(),
  fallback: z.boolean().default(true),
});

export async function POST(req: NextRequest) {
  const blocked = await generationBlocked();
  if (blocked) return NextResponse.json({ error: blocked }, { status: 503 });

  const burst = rateLimit(req, { key: 'prompt:burst', limit: 6, windowMs: 60 * 1000 });
  if (!burst.ok) return NextResponse.json({ error: 'Too fast. Wait a minute and try again.' }, { status: 429 });

  const body = await req.json().catch(() => ({}));
  const parsed = schema.safeParse(body);
  // Hourly free cap only for Banter's own AI. Custom-provider users pay
  // their own provider, so no hourly cap for them.
  if (parsed.success && !parsed.data.custom) {
    const hourly = await rateLimitDb(`prompt:hour:${clientIp(req)}`, 30, 60 * 60 * 1000);
    if (!hourly) return NextResponse.json({ error: 'Free limit for this hour is over. Log in or add your own API key for more.' }, { status: 429 });
  }
  if (!parsed.success) return NextResponse.json({ error: 'Write your thought first (at least a few words).' }, { status: 400 });

  const output = await makePrompt(parsed.data);
  return NextResponse.json(output);
}
