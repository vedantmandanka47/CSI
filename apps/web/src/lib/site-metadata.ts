import type { Metadata } from 'next';

export const siteOrigin = new URL(process.env.PUBLIC_APP_URL || 'https://csi.gcet.ac.in').origin;

export function publicMetadata(path: string, title: string, description: string): Metadata {
  const url = new URL(path, siteOrigin).href;
  const image = new URL('/brand/csi-logo.png', siteOrigin).href;
  return {
    title,
    description,
    robots: { index: true, follow: true },
    alternates: { canonical: url },
    openGraph: {
      type: 'website',
      siteName: 'CSI GCET SB',
      url,
      title,
      description,
      images: [{ url: image, width: 250, height: 250, alt: 'CSI GCET Student Branch logo' }],
    },
    twitter: { card: 'summary', title, description, images: [image] },
  };
}
