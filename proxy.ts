import createMiddleware from 'next-intl/middleware';
import { NextResponse, type NextRequest } from 'next/server';
import { getSessionCookie } from 'better-auth/cookies';
import { routing } from './i18n/routing';

// Next.js 16 renamed the `middleware` file convention to `proxy`. next-intl
// still ships its locale handler under `next-intl/middleware`; the wrapper
// below is an equivalent proxy function with a stable name.
const intlMiddleware = createMiddleware(routing);

export default function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // The CMS lives outside the localised site, so it must never be
  // locale-prefixed by next-intl.
  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    return guardAdmin(request);
  }

  return intlMiddleware(request);
}

/**
 * Optimistic gate for the CMS. It only checks that a session cookie exists —
 * real authorization (role checks) happens inside every Convex function.
 */
function guardAdmin(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === '/admin/login') return NextResponse.next();

  if (getSessionCookie(request)) return NextResponse.next();

  const loginUrl = new URL('/admin/login', request.url);
  loginUrl.searchParams.set('redirect', pathname);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ['/((?!api|_next|_vercel|.*\\..*).*)']
};
