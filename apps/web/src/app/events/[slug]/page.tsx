import { StructuredData } from '@/components/structured-data';
import { siteOrigin } from '@/lib/site-metadata';
import { eventBySlug } from '@/lib/public-events';
import Detail from './detail';
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const event = await eventBySlug(slug);
  return (
    <>
      {event && (
        <StructuredData
          value={{
            '@context': 'https://schema.org',
            '@type': 'Event',
            name: event.title,
            description: event.description,
            url: siteOrigin + '/events/' + event.slug,
            startDate: event.starts_at,
            endDate: event.ends_at,
            location: event.venue ? { '@type': 'Place', name: event.venue.name } : undefined,
          }}
        />
      )}
      <Detail key={slug} initial={event} />
    </>
  );
}
