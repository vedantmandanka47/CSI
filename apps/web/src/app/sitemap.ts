import { publicCalendar } from '@/lib/public-events';
export const dynamic = 'force-dynamic';
import type { MetadataRoute } from 'next';
import { siteOrigin as baseUrl } from '@/lib/site-metadata';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const publicRoutes: Array<{
    path: string;
    changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'];
    priority: number;
  }> = [
    { path: '/', changeFrequency: 'weekly', priority: 1.0 },
    { path: '/about', changeFrequency: 'monthly', priority: 0.8 },
    { path: '/team', changeFrequency: 'monthly', priority: 0.8 },
    { path: '/events', changeFrequency: 'daily', priority: 0.9 },
    { path: '/verify', changeFrequency: 'monthly', priority: 0.7 },
    { path: '/privacy', changeFrequency: 'yearly', priority: 0.5 },
    { path: '/terms', changeFrequency: 'monthly', priority: 0.7 },
  ];

  const urls: MetadataRoute.Sitemap = publicRoutes.map((route) => ({
    url: `${baseUrl}${route.path}`,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));
  const seen = new Set<string>();
  for (let page = 1; ; page++) {
    const result = await publicCalendar(
      new URLSearchParams({ status: 'all', per_page: '100', page: String(page) }),
    );
    if (!result) break;
    for (const event of result.data) {
      if (seen.has(event.slug)) continue;
      seen.add(event.slug);
      urls.push({ url: baseUrl + '/events/' + event.slug, lastModified: event.updated_at });
    }
    if (page >= result.meta.total_pages || !result.data.length) break;
  }
  return urls;
}
