import type { ReactNode } from 'react';
import { publicMetadata } from '@/lib/site-metadata';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!/^[a-z0-9-]{2,100}$/.test(slug)) return {};
  // The detail endpoint includes personal registration state. Keep it out of previews.
  const title = slug.replaceAll('-', ' ').replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
  return publicMetadata(
    '/events/' + slug,
    title + ' | CSI GCET SB',
    'View the event schedule, venue and registration details from CSI GCET Student Branch.',
  );
}

export default function EventLayout({ children }: { children: ReactNode }) {
  return children;
}
