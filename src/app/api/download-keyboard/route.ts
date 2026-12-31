import { NextRequest, NextResponse } from 'next/server';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { getCurrentUser } from '@/lib/auth';
import { logSecurityEvent } from '@/lib/securityEvents';
import { appBaseUrl } from '@/lib/oauth';
import { canUseKeyboard } from '@/lib/plans';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const base = appBaseUrl(req.nextUrl.origin);
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.redirect(new URL('/login', base));
  }

  // APK must NOT live in public/ (anyone could fetch it without login).
  // Set KEYBOARD_APK_PATH to a private file outside the web root, or place
  // the APK in private-downloads/ on the server (gitignored, never committed).
  if (!canUseKeyboard(user)) {
    return NextResponse.redirect(new URL('/dashboard/upgrade', base));
  }
  const apkPath = process.env.KEYBOARD_APK_PATH || join(process.cwd(), 'private-downloads', 'banter-keyboard-beta.apk');
  if (!existsSync(apkPath)) {
    await logSecurityEvent({ req, userId: user.id, eventType: 'keyboard_download', source: 'web', success: false, severity: 'warn', metadata: { reason: 'apk_missing' } });
    return new NextResponse(
      'Banter Keyboard beta APK is not uploaded yet. Please check the /keyboard page or ask HNY Labs for the latest beta link.',
      { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } },
    );
  }
  await logSecurityEvent({ req, userId: user.id, eventType: 'keyboard_download', source: 'web', success: true });
  const apk = readFileSync(apkPath);
  return new NextResponse(apk, {
    headers: {
      'Content-Type': 'application/vnd.android.package-archive',
      'Content-Disposition': 'attachment; filename="banter-keyboard-beta.apk"',
      'Cache-Control': 'private, no-store',
    },
  });
}
