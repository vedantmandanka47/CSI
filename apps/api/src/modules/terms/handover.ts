import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { AcademicTerm, Prisma } from '@prisma/client';
import { createHash } from 'node:crypto';
import { ExecuteRolloverRequest } from '@csi/shared';
import { ledger } from '../admin/finance-ledger.js';
import { transferOffice } from '../admin/authority.service.js';
import { person } from '../attendance/attendance-rules.js';
type Tx = Prisma.TransactionClient;
export async function leader(tx: Tx, id: string) {
  const p = await person(tx, id);
  if (p.rank !== 3) throw new ForbiddenException();
  return p.roles.includes('president');
}
export async function annual(tx: Tx, term: AcademicTerm) {
  const events = await tx.event.findMany({
    where: {
      filesClosed: false,
      OR: [
        { handoverTerm: term.id },
        { handoverTerm: null, startsAt: { gte: term.startDate, lte: term.endDate } },
      ],
    },
    select: {
      id: true,
      title: true,
      state: true,
      startsAt: true,
      attendanceRoster: { select: { revision: true } },
      transferWork: true,
      updatedAt: true,
      attendanceRecords: {
        where: { status: 'verified' },
        select: { subjectId: true, subjectType: true },
      },
    },
    orderBy: { id: 'asc' },
  });
  const ids = events.map((e) => e.id);
  const where = { OR: [{ eventId: { in: ids } }, { task: { eventId: { in: ids } } }] };
  const versions = await tx.workVersion.findMany({
    where,
    select: {
      id: true,
      series: true,
      number: true,
      state: true,
      fileId: true,
      eventId: true,
      task: { select: { eventId: true } },
    },
    orderBy: { id: 'asc' },
  });
  const comments = await tx.taskComment.findMany({
    where: { task: { eventId: { in: ids } } },
    select: { id: true, fileId: true, task: { select: { eventId: true } } },
    orderBy: { id: 'asc' },
  });
  const assets = await tx.committeeAsset.findMany({
    where,
    select: {
      id: true,
      storagePath: true,
      eventId: true,
      updatedAt: true,
      task: { select: { eventId: true } },
    },
    orderBy: { id: 'asc' },
  });
  const tasks = await tx.task.findMany({
    where: { eventId: { in: ids } },
    select: { id: true, eventId: true, status: true, updatedAt: true },
    orderBy: { id: 'asc' },
  });
  const l = await ledger(tx);
  const items = events.map((e) => {
    const count = new Set(e.attendanceRecords.map((a) => a.subjectType + a.subjectId)).size;
    const ran = e.state !== 'cancelled' && (e.state === 'completed' || count > 0);
    const unfinished =
      !['completed', 'cancelled'].includes(e.state) ||
      tasks.some((t) => t.eventId === e.id && !['completed', 'cancelled'].includes(t.status));
    return {
      id: e.id,
      title: e.title,
      state: e.state,
      date: e.startsAt.toISOString(),
      ran,
      count,
      unfinished,
      carry: unfinished && e.transferWork,
      documents:
        versions.filter((v) => (v.eventId ?? v.task?.eventId) === e.id).length +
        comments.filter((v) => v.task.eventId === e.id).length +
        assets.filter((v) => (v.eventId ?? v.task?.eventId) === e.id).length,
    };
  });
  const carried = items.filter((e) => e.carry).map((e) => e.id);
  const pending = l.entries.filter(
    (e) => ['pending', 'overrun'].includes(e.state) && !carried.includes(e.eventId ?? ''),
  ).length;
  const report = {
    term: term.code,
    items,
    ran: items.filter((e) => e.ran).length,
    available: l.statement.available,
    reserved: l.statement.reserved,
    opening: l.carry ? l.statement.available : 0,
    carry: l.carry,
    pending,
  };
  const digest = createHash('sha256')
    .update(
      JSON.stringify([
        term.id,
        report,
        versions,
        comments,
        assets,
        tasks,
        l.periods[0]?.id,
        l.statement,
        events.map((e) => [e.updatedAt,e.attendanceRoster?.revision]),
      ]),
    )
    .digest('hex');
  return { report, digest, carried, versions, assets, comments, statement: l.statement };
}
export async function closeYear(
  tx: Tx,
  term: AcademicTerm,
  target: AcademicTerm,
  actor: string,
  params: ExecuteRolloverRequest,
) {
  if (!term.isCurrent || term.status !== 'active' || !(await leader(tx, actor)))
    throw new ForbiddenException('Only the active President may close the current term.');
  const check = params.handover;
  if (!check?.archived)
    throw new BadRequestException('Review the year and confirm manual archival first.');
  const { report, digest, carried, versions, assets, comments, statement } = await annual(tx, term);
  if (check.digest !== digest)
    throw new ConflictException(
      'Event files, carry choices or finances changed. Review the year again.',
    );
  if (report.pending)
    throw new ConflictException(
      'Resolve pending financial requests or carry their unfinished event.',
    );
  if (check.successor) {
    const former = await transferOffice(
      tx,
      actor,
      check.successor,
      target.endDate.toISOString(),
      'Annual handover ' + term.code,
      false,
    );
    if (
      params.incomingAppointments.some(
        (a) => former.includes(a.userId) || (a.userId === check.successor && a.roleCode === 'vp'),
      )
    )
      throw new ConflictException(
        'Outgoing Mentors cannot hold incoming appointments. Check the incoming roster.',
      );
  }
  const closed = report.items.filter((e) => !e.carry).map((e) => e.id);
  const remove = (v: { eventId?: string | null; task: { eventId: string | null } | null }) =>
    closed.includes(v.eventId ?? v.task?.eventId ?? '') && !carried.includes(v.task?.eventId ?? '');
  const docs = versions.filter(remove),
    notes = comments.filter(remove),
    stored = assets.filter(remove);
  const files = [...docs, ...notes].flatMap((v) => (v.fileId ? [v.fileId] : []));
  await tx.event.updateMany({
    where: { id: { in: carried } },
    data: { handoverTerm: target.id, transferWork: false },
  });
  await tx.event.updateMany({
    where: { id: { in: closed } },
    data: { filesClosed: true, posterUrl: null, transferWork: false },
  });
  await tx.workVersion.deleteMany({ where: { id: { in: docs.map((v) => v.id) } } });
  await tx.taskComment.deleteMany({ where: { id: { in: notes.map((v) => v.id) } } });
  await tx.workFile.deleteMany({
    where: { id: { in: files }, versions: { none: {} }, comments: { none: {} } },
  });
  await tx.attendanceRoster.deleteMany({ where: { eventId: { in: closed } } });
  if (stored.length) {
    await tx.assetRemoval.createMany({
      data: stored.map((a) => ({ path: a.storagePath })),
      skipDuplicates: true,
    });
    await tx.committeeAsset.deleteMany({ where: { id: { in: stored.map((a) => a.id) } } });
  }
  const label = 'Term ' + term.code + ' · ' + term.id.slice(0, 8);
  const period = await tx.financePeriod.create({
    data: { label, carry: report.carry, closedAt: new Date(), statement: { ...statement, label } },
  });
  await tx.annualReport.create({ data: { termId: term.id, summary: report } });
  await tx.auditLog.create({
    data: {
      actorId: actor,
      action: 'ANNUAL_ARCHIVE_CONFIRMED',
      targetType: 'term',
      targetId: term.id,
      afterJson: {
        digest,
        carried,
        closed,
        period: period.id,
        opening: report.opening,
        removed: docs.length + notes.length + stored.length,
      },
    },
  });
  return carried;
}
export async function activeTerm(tx: Tx) {
  const term = await tx.academicTerm.findFirst({ where: { isCurrent: true, status: 'active' } });
  if (!term) throw new NotFoundException('No current term to close.');
  return term;
}
