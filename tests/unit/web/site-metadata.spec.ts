import { describe, expect, it } from 'vitest';
import { publicMetadata, siteOrigin } from '@/lib/site-metadata';
import { generateMetadata } from '@/app/events/[slug]/layout';

describe('Public previews', () => {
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
    expect(await metadata('annual-meet')).toMatchObject({
      alternates: { canonical: siteOrigin + '/events/annual-meet' },
      robots: { index: true, follow: true },
    });
  });
});
