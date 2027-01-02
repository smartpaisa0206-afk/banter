import { NextRequest, NextResponse } from 'next/server';
import { SESSION_COOKIE } from './lib/config';

// Route-level auth gate. NOTE: this is cookie-presence based only — it checks
// that the session cookie EXISTS, not that the token inside it is valid or
// unexpired. Layouts (src/app/(app)/layout.tsx, src/app/admin/layout.tsx)
// still perform real token verification via getCurrentUser(); this middleware
// just gives faster redirect UX and keeps deep-link ?next= targets intact.
export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const hasSession = !!req.cookies.get(SESSION_COOKIE)?.value;

  const requestHeaders = new Headers(req.headers);
  requestHeaders.set('x-pathname', pathname);
  const res = NextResponse.next({ request: { headers: requestHeaders } });

  if (!hasSession && (pathname.startsWith('/dashboard') || pathname.startsWith('/admin'))) {
    const url = req.nextUrl.clone();
    url.pathname = '/login';
    // pathname is server-resolved (always starts with '/'); never let it become a protocol-relative URL.
    const target = pathname.startsWith('/') && !pathname.startsWith('//') ? pathname + req.nextUrl.search : '/dashboard';
    url.searchParams.set('next', target);
    return NextResponse.redirect(url);
  }

  // NOTE: do NOT bounce /login|/signup to /dashboard on cookie presence alone.
  // An expired/invalid cookie would loop: middleware -> /dashboard -> layout
  // verification fails -> /login -> middleware -> ... The login/signup server
  // pages verify the session for real and redirect only when it is valid.
  return res;
}

export const config = {
  matcher: [
    // Protected areas + auth pages; static assets, API, and public files excluded.
    '/dashboard/:path*',
    '/admin/:path*',
    '/login',
    '/signup',
  ],
};
