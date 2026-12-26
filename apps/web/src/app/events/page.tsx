import { publicCalendar } from '@/lib/public-events';
import { publicMetadata } from '@/lib/site-metadata';
import CalendarPage from './calendar';

export const metadata = publicMetadata(
  '/events',
  'Event calendar | CSI GCET SB',
  'Browse upcoming and past GCET student branch events, workshops and competitions.',
);

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const filters = await searchParams;
  const params = new URLSearchParams({ status: 'upcoming', page: '1' });
  for (const key of ['status', 'page', 'q', 'category']) {
    const value = filters[key];
    if (typeof value === 'string' && value.length <= 100) params.set(key, value);
  }
  const initial = await publicCalendar(params);
  return <CalendarPage initial={initial} />;
}
