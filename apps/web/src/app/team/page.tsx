import { publicMetadata } from '@/lib/site-metadata';
import { Team, type Directory } from './team';
import './team.css';

export const metadata = publicMetadata(
  '/team',
  'Team and committees | CSI GCET SB',
  'Meet our leadership, committees and mentors.',
);
export const dynamic = 'force-dynamic';

async function directory(): Promise<Directory | null> {
  try {
    const origin = process.env.API_INTERNAL_URL || 'http://localhost:4000';
    const res = await fetch(origin + '/api/public/team', {
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(4500),
    });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.cards)) return data;
    }
  } catch {
    /* Keep navigation available while the directory is offline. */
  }
  return null;
}

export default async function TeamPage() {
  const data = await directory();
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="mb-8 text-4xl font-semibold tracking-tight sm:text-5xl">Our team</h1>
      {data ? (
        <Team initial={data} />
      ) : (
        <p role="status">The team directory is unavailable. Please try again later.</p>
      )}
    </div>
  );
}
