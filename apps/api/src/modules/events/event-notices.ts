import { Event, Prisma } from '@prisma/client';
import { defaultCommunications } from '@csi/shared';
import { PrismaService } from '../../infra/prisma/prisma.service.js';
import { EmailService } from '../../infra/email/email.service.js';
import { currentPolicy } from '../../common/utils/account-access.js';

export async function queueChange(tx: Prisma.TransactionClient, previous: Event, event: Event) {
  const date = (d: Date) =>
    d.toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      dateStyle: 'medium',
      timeStyle: 'short',
    }) + ' IST';
  const message =
    previous.title +
    ' (' +
    date(previous.startsAt) +
    ') ' +
    (event.state === 'cancelled'
      ? 'has been cancelled.'
      : 'has been postponed. The tentative new start is ' +
        date(event.startsAt) +
        '. Please wait for confirmation.');
  const common = { eventId: event.id, revision: event.revision, message };
  const registered = {
    eventId: event.id,
    status: { in: ['registered', 'waitlisted', 'attended'] },
  };
  const tasks = await tx.task.findMany({
    where: { eventId: event.id, status: { not: 'cancelled' } },
    select: { assignedToId: true },
  });
  const members = await tx.registration.findMany({ where: registered, select: { userId: true } });
  const guests = await tx.eventGuest.findMany({
    where: registered,
    select: { id: true, email: true },
  });
  const people = await tx.user.findMany({
    where: {
      id: {
        in: [
          ...members.map((m) => m.userId),
          ...tasks.flatMap((t) => (t.assignedToId ? [t.assignedToId] : [])),
        ],
      },
      status: 'active',
    },
    select: { id: true, email: true },
  });
  const emails = new Set(people.map((p) => p.email.toLowerCase()));
  await tx.eventNotice.createMany({
    data: [
      ...people.map((p) => ({ ...common, userId: p.id })),
      ...guests
        .filter((g) => !emails.has(g.email.toLowerCase()))
        .map((g) => ({ ...common, guestId: g.id })),
    ],
    skipDuplicates: true,
  });
}

export async function deliverChanges(db: PrismaService, mail: EmailService, eventId?: string) {
  const now = new Date();
  const pending = {
    eventId,
    sent: false,
    OR: [{ attempt: null }, { attempt: { lt: new Date(+now - 900000) } }],
  };
  const notices = await db.eventNotice.findMany({
    where: pending,
    orderBy: { createdAt: 'asc' },
    include: {
      user: { select: { email: true, noticeEmail: true, status: true } },
      guest: { select: { email: true } },
    },
  });
  if (!notices.length) return;
  const defaults = (await currentPolicy(db)).communications ?? defaultCommunications;
  for (const n of notices) {
    const claim = await db.eventNotice.updateMany({
      where: { ...pending, id: n.id },
      data: { attempt: now },
    });
    if (!claim.count) continue;
    const to = n.user?.email ?? n.guest?.email;
    const muted = n.user && (n.user.status !== 'active' || !(n.user.noticeEmail ?? defaults.email));
    if (to && !muted) {
      const escaped = n.message
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;');
      const sent = await mail
        .sendMail({
          to,
          subject:
            n.revision < 0 ? 'CSI GCET late certificate task' : 'CSI GCET event schedule change',
          text: n.message,
          html: '<p>' + escaped + '</p>',
        })
        .catch(() => false);
      if (!sent) continue;
    }
    await db.eventNotice.updateMany({ where: { id: n.id }, data: { sent: true } });
  }
}
