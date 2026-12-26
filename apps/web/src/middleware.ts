import { NextResponse, type NextRequest } from 'next/server';
export function middleware(request: NextRequest) {
  const nonce = btoa(crypto.randomUUID());
  const policy = [
    "default-src 'self'",
    "base-uri 'self'",
    "frame-ancestors 'none'",
    "object-src 'none'",
    "form-action 'self'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    "style-src 'self' 'unsafe-inline'",
    "connect-src 'self'" + (process.env.NODE_ENV === 'development' ? ' ws:' : ''),
    "script-src 'self' 'nonce-" +
      nonce +
      "'" +
      (process.env.NODE_ENV === 'development' ? " 'unsafe-eval'" : ''),
    'report-uri /csp-report',
  ].join('; ');
  const headers = new Headers(request.headers);
  headers.set('x-nonce', nonce);
  headers.set('Content-Security-Policy', policy);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set('Content-Security-Policy', policy);
  response.headers.set('Cache-Control', 'private, no-store');
  return response;
}
export const config = {
  matcher: [
    '/((?!api/|_next/|brand/|app-icon/|csp-report|robots.txt|sitemap.xml|manifest.webmanifest|sw.js).*)',
  ],
};
