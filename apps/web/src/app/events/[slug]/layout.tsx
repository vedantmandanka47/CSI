import { eventBySlug } from '@/lib/public-events';
import type { ReactNode } from 'react';
import { publicMetadata } from '@/lib/site-metadata';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!/^[a-z0-9-]{1,150}$/i.test(slug)) return {};
  const event = await eventBySlug(slug);
  if (!event) return { title: 'Event unavailable | CSI GCET SB' };
  return publicMetadata(
    '/events/' + event.slug,
    event.title + ' | CSI GCET SB',
    event.description.slice(0, 180),
  );
}

export default function EventLayout({ children }: { children: ReactNode }) {
  return children;
}
