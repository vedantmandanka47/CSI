import { describe, expect, it, vi, afterEach } from 'vitest';
import { publicMetadata, siteOrigin } from '@/lib/site-metadata';
import { generateMetadata } from '@/app/events/[slug]/layout';

describe('Public previews', () => {
  afterEach(() => vi.unstubAllGlobals());
  it('uses one canonical address and a local logo for social previews', () => {
    const page = publicMetadata('/events', 'Events', 'Calendar');
    const url = siteOrigin + '/events';
    expect(page.alternates?.canonical).toBe(url);
    expect(page.openGraph).toMatchObject({
      url,
      images: [{ url: siteOrigin + '/brand/csi-logo.png', width: 250, height: 250 }],
    });
    expect(page.twitter).toMatchObject({ card: 'summary' });
  });

  it('does not opt malformed event URLs into indexing', async () => {
    const metadata = (slug: string) => generateMetadata({ params: Promise.resolve({ slug }) });
    expect(await metadata('../dashboard')).toEqual({});
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        Response.json({
          data: {
            id: '11111111-1111-4111-8111-111111111111',
            slug: 'annual-meet',
            title: 'Annual meeting',
            description: 'A meeting',
            category: 'workshop',
            state: 'published',
            capacity: 40,
            registered_count: 0,
            remaining_capacity: 40,
            is_full: false,
            is_registration_open: false,
            starts_at: '2035-01-01T00:00:00Z',
            ends_at: '2035-01-01T01:00:00Z',
          },
        }),
      ),
    );
    expect(await metadata('annual-meet')).toMatchObject({
      title: 'Annual meeting | CSI GCET SB',
      alternates: { canonical: siteOrigin + '/events/annual-meet' },
      robots: { index: true, follow: true },
    });
  });
});
