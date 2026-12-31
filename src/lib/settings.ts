import { db } from './db';
import { settings } from './db/schema';
import { eq } from 'drizzle-orm';

export async function getSetting(key: string, def: string): Promise<string> {
  const r = await db.select({ value: settings.value }).from(settings).where(eq(settings.key, key)).limit(1);
  return r[0]?.value ?? def;
}

export async function setSetting(key: string, value: string): Promise<void> {
  await db
    .insert(settings)
    .values({ key, value })
    .onConflictDoUpdate({ target: settings.key, set: { value } });
}

/** Admin kill-switches, enforced on generation routes. */
export async function generationBlocked(): Promise<string | null> {
  const [maintenance, llm] = await Promise.all([
    getSetting('maintenance', 'false').catch(() => 'false'),
    getSetting('llm_enabled', 'true').catch(() => 'true'),
  ]);
  if (maintenance === 'true') return 'Banter is under maintenance. Please try again shortly.';
  if (llm === 'false') return 'Generation is temporarily paused. Please try again shortly.';
  return null;
}
