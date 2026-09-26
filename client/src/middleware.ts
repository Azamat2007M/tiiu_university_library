import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const url = request.nextUrl;
  const hostname = request.headers.get('host') || '';
  const token = request.cookies.get('access_token')?.value;
  const isAdminSubdomain = 
    hostname.startsWith('admin.library.local') || 
    hostname.startsWith('admin.library.uz');

  if (isAdminSubdomain) {
    if (
      url.pathname.startsWith('/_next') ||
      url.pathname.startsWith('/api') ||
      url.pathname.includes('.')
    ) {
      return NextResponse.next();
    }

    const isLoginPage = url.pathname === '/login' || url.pathname === '/admin/login';

    if (!token && !isLoginPage) {
      return NextResponse.redirect(new URL('/login', request.url));
    }

    if (token && isLoginPage) {
      return NextResponse.redirect(new URL('/', request.url));
    }

    if (url.pathname.startsWith('/admin') || url.pathname.startsWith('/login')) {
      return NextResponse.next();
    }

    url.pathname = `/admin${url.pathname}`;
    return NextResponse.rewrite(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
};