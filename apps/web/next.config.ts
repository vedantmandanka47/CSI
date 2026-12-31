import { execFileSync } from 'node:child_process';
import type { NextConfig } from 'next';

const apiInternalUrl = process.env.API_INTERNAL_URL || 'http://localhost:4000';
const isProduction = process.env.NODE_ENV === 'production';

const cspDirectives = [
  "default-src 'self'",
  "script-src 'self'",
  "base-uri 'self'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "form-action 'self'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "style-src 'self' 'unsafe-inline'",
  'report-uri /csp-report',
  "connect-src 'self'",
].join('; ');

function buildCommit() {
  try {
    return execFileSync('git', ['rev-parse', '--verify', 'HEAD'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    return '';
  }
}

const nextConfig: NextConfig = {
  env: { CSI_BUILD_COMMIT: buildCommit() },
  // Keep descriptions in the initial head for all clients, including link previews.
  htmlLimitedBots: /.*/,
  reactStrictMode: true,

  // ARCH-01: Reverse proxy rewrite. The browser never calls the API directly.
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: `${apiInternalUrl}/api/:path*`,
      },
    ];
  },

  // SEC-02: Strict security headers
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Cross-Origin-Opener-Policy',
            value: 'same-origin',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
          ...(!isProduction
            ? [
                {
                  // Middleware supplies the enforcing policy and its per-response nonce.
                  key: 'Content-Security-Policy-Report-Only',
                  value: cspDirectives,
                },
              ]
            : []),
          ...(isProduction
            ? [
                {
                  key: 'Strict-Transport-Security',
                  value: 'max-age=63072000; includeSubDomains; preload',
                },
              ]
            : []),
        ],
      },
      ...[
        '/dashboard',
        '/account',
        '/admin',
        '/passport',
        '/workspaces',
        '/id-card',
        '/api',
        '/sw.js',
      ].map((route) => ({
        source: route.endsWith('.js') ? route : route + '/:path*',
        headers: [{ key: 'Cache-Control', value: 'private, no-store, max-age=0' }],
      })),
      // TASK-046 / B21 / HR-008 / F36: Token-bearing & auth-sensitive routes send no-referrer
      ...['/reset-password', '/verify-email', '/register'].flatMap((route) => [
        {
          source: route,
          headers: [
            {
              key: 'Referrer-Policy',
              value: 'no-referrer',
            },
          ],
        },
        {
          source: `${route}/:path*`,
          headers: [
            {
              key: 'Referrer-Policy',
              value: 'no-referrer',
            },
          ],
        },
      ]),
      {
        // TASK-020 / B09 / F14 / HR-003: Scope Permissions-Policy to permit camera=(self) specifically for /scanner
        source: '/scanner',
        headers: [
          {
            key: 'Cache-Control',
            value: 'private, no-store, max-age=0',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(self), microphone=(), geolocation=()',
          },
        ],
      },
      {
        // TASK-020 / B09 / F14 / HR-003: Scope Permissions-Policy to permit camera=(self) specifically for /scanner/:path*
        source: '/scanner/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'private, no-store, max-age=0',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(self), microphone=(), geolocation=()',
          },
        ],
      },
    ];
  },
};

export default nextConfig;
