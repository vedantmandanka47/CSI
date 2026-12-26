import type { Prisma } from '@prisma/client';

// Query events so multiple sessions can never multiply an achievement.
export async function achievements(db: Prisma.TransactionClient, id: string) {
  const events = await db.event.findMany({
    where: {
      attendanceRecords: { some: { subjectType: 'member', subjectId: id, status: 'verified' } },
    },
    select: { id: true, title: true, startsAt: true, skills: true },
    orderBy: [{ startsAt: 'desc' }, { id: 'asc' }],
  });
  const date = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  return events.map((e) => ({
    id: e.id,
    title: e.title,
    date: date.format(e.startsAt),
    skills: [...new Set(e.skills.map((skill) => skill.trim()).filter(Boolean))],
  }));
}
export function reportLines(events: Awaited<ReturnType<typeof achievements>>) {
  return [
    'CSI GCET · Verified attendance',
    'Events attended · ' + events.length,
    ...events.flatMap((e) => [
      '',
      e.date + '  ' + e.title,
      'Skills covered by the event · ' + (e.skills.join(', ') || 'None announced'),
    ]),
  ];
}
