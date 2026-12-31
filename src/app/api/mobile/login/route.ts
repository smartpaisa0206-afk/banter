import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { users } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { verifyPassword, createMobileToken } from '@/lib/auth';
import { logSecurityEvent } from '@/lib/securityEvents';
import { rateLimit } from '@/lib/rateLimit';
import { canUseKeyboard } from '@/lib/plans';
import { z } from 'zod';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(1).max(200),
  device: z.string().max(64).optional(),
});

// Native keyboard login: returns a bearer token the keyboard stores on-device.
export async function POST(req: NextRequest) {
  const rl = rateLimit(req, { key: 'mobile:login', limit: 8, windowMs: 15 * 60 * 1000 });
  if (!rl.ok) {
    await logSecurityEvent({ req, eventType: 'mobile_login_failed', source: 'android_keyboard', success: false, severity: 'warn', metadata: { reason: 'rate_limited' } });
    return NextResponse.json({ error: 'Too many login attempts. Try again later.' }, { status: 429 });
  }

  const body = await req.json().catch(() => ({}));
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: 'Invalid input' }, { status: 400 });

  const { email, password, device } = parsed.data;
  const normalizedEmail = email.trim().toLowerCase();
  const u = await db.query.users.findFirst({ where: eq(users.email, normalizedEmail) });
  if (!u || !verifyPassword(password, u.passwordHash, u.salt) || u.status === 'banned') {
    // NOTE: the raw email is intentionally NOT stored in metadata_json —
    // only the device + reason are logged on failed logins.
    await logSecurityEvent({ req, userId: u?.id || null, eventType: 'mobile_login_failed', source: 'android_keyboard', success: false, severity: u?.status === 'banned' ? 'critical' : 'warn', metadata: { device, reason: u?.status === 'banned' ? 'banned' : 'invalid_credentials' } });
    return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
  }
  if (!canUseKeyboard(u)) {
    return NextResponse.json({ error: 'Keyboard is a Premium feature. Upgrade to use Banter Keyboard.' }, { status: 403 });
  }
  const token = await createMobileToken(u.id, device);
  await logSecurityEvent({ req, userId: u.id, eventType: 'mobile_login_success', source: 'android_keyboard', success: true, metadata: { device } });
  return NextResponse.json({
    token,
    user: { id: u.id, email: u.email, role: u.role },
  });
}
