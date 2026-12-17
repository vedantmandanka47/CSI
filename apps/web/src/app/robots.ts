import type { MetadataRoute } from 'next';

const baseUrl = (process.env.PUBLIC_APP_URL || 'http://localhost:3000').replace(/\/+$/, '');

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/about', '/team', '/events', '/verify', '/privacy'],
        disallow: [
          '/api/',
          '/admin/',
          '/dashboard',
          '/id-card',
          '/passport',
          '/workspaces/',
          '/scanner',
          '/reset-password',
          '/verify-email',
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
