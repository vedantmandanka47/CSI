import { cache } from 'react';
import { PaginatedEventsResponseSchema, PublicEventSummarySchema } from '@csi/shared';
import { notFound } from 'next/navigation';

const visible = (event: { state: string; slug: string }) =>
  ['published', 'registration_open', 'live', 'completed', 'certified'].includes(event.state) &&
  /^[a-z0-9-]{1,150}$/i.test(event.slug);
async function anonymous(path: string) {
  try {
    const response = await fetch(
      (process.env.API_INTERNAL_URL || 'http://localhost:4000') + '/api/events' + path,
      {
        cache: 'no-store',
        redirect: 'error',
        credentials: 'omit',
        signal: AbortSignal.timeout(4000),
      },
    );
    if (response.status === 404) return 'missing';
    return response.ok ? await response.json() : null;
  } catch {
    return null;
  }
}
export const eventBySlug = cache(async (slug: string) => {
  if (!/^[a-z0-9-]{1,150}$/i.test(slug)) notFound();
  const body = await anonymous('/' + slug);
  if (body === 'missing') notFound();
  const parsed = PublicEventSummarySchema.safeParse(body?.data);
  if (!parsed.success) return null;
  if (!visible(parsed.data)) notFound();
  return parsed.data;
});
export async function publicCalendar(params: URLSearchParams) {
  const parsed = PaginatedEventsResponseSchema.safeParse(await anonymous('?' + params));
  if (!parsed.success) return null;
  return { ...parsed.data, data: parsed.data.data.filter(visible) };
}
