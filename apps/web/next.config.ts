import type { NextConfig } from 'next';

const apiInternalUrl = process.env.API_INTERNAL_URL || 'http://localhost:4000';

const nextConfig: NextConfig = {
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
        ],
      },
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
            key: 'Permissions-Policy',
            value: 'camera=(self), microphone=(), geolocation=()',
          },
        ],
      },
    ];
  },
};

export default nextConfig;

