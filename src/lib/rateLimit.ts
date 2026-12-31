import type { NextRequest } from 'next/server';

const buckets = new Map<string, { count: number; resetAt: number }>();

export function clientIp(req: NextRequest): string {
  return (req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'local').split(',')[0].trim();
}

export function rateLimit(req: NextRequest, opts: { key: string; limit: number; windowMs: number; userId?: string | null }) {
  const id = `${opts.key}:${opts.userId || clientIp(req)}`;
  const now = Date.now();
  const bucket = buckets.get(id);
  if (!bucket || now > bucket.resetAt) {
    buckets.set(id, { count: 1, resetAt: now + opts.windowMs });
    return { ok: true, remaining: opts.limit - 1, resetAt: now + opts.windowMs };
  }
  if (bucket.count >= opts.limit) {
    return { ok: false, remaining: 0, resetAt: bucket.resetAt };
  }
  bucket.count += 1;
  return { ok: true, remaining: opts.limit - bucket.count, resetAt: bucket.resetAt };
}

import { db } from './db';
import { rateLimits } from './db/schema';
import { eq } from 'drizzle-orm';

/**
 * DB-backed rate limit for auth-critical routes. Holds across serverless
 * instances, unlike the in-memory buckets above. Fails open on DB error so
 * a DB blip cannot lock everyone out (in-memory limit still applies).
 */
export async function rateLimitDb(id: string, limit: number, windowMs: number): Promise<boolean> {
  const now = Date.now();
  try {
    const rows = await db.select().from(rateLimits).where(eq(rateLimits.id, id)).limit(1);
    const row = rows[0];
    if (!row || now > row.resetAt) {
      await db.insert(rateLimits).values({ id, count: 1, resetAt: now + windowMs })
        .onConflictDoUpdate({ target: rateLimits.id, set: { count: 1, resetAt: now + windowMs } });
      return true;
    }
    if (row.count >= limit) return false;
    await db.update(rateLimits).set({ count: row.count + 1 }).where(eq(rateLimits.id, id));
    return true;
  } catch {
    return true;
  }
}
