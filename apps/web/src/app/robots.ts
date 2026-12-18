import type { MetadataRoute } from 'next';
import { siteOrigin as baseUrl } from '@/lib/site-metadata';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/about', '/team', '/events', '/verify', '/privacy', '/terms'],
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
