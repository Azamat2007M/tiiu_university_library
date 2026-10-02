import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const url = request.nextUrl;
  const hostname = request.headers.get('host') || '';

  if (
    url.pathname.startsWith('/_next') ||
    url.pathname.startsWith('/api') ||
    url.pathname.includes('.')
  ) {
    return NextResponse.next();
  }

  const token = request.cookies.get('access_token')?.value;
  const isSubdomainAdmin = hostname.startsWith('admin.');
  const isPathAdmin = url.pathname.startsWith('/admin');
  const isAdminContext = isSubdomainAdmin || isPathAdmin;

  if (isAdminContext) {
    const isLoginPage =
      url.pathname === '/login' ||
      url.pathname === '/admin/login';

    if (!token && !isLoginPage) {
      const loginUrl = isSubdomainAdmin ? '/login' : '/admin/login';
      return NextResponse.redirect(new URL(loginUrl, request.url));
    }

    if (token && isLoginPage) {
      const homeUrl = isSubdomainAdmin ? '/' : '/admin';
      return NextResponse.redirect(new URL(homeUrl, request.url));
    }

    if (isSubdomainAdmin) {
      if (!url.pathname.startsWith('/admin')) {
        url.pathname = `/admin${url.pathname}`;
        return NextResponse.rewrite(url);
      }
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
};