import { Prisma } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { journal } from './lifecycle-files.js';

type Tx = Prisma.TransactionClient;
export const former = '00000000-0000-4000-8000-000000000005';
export async function redact(tx: Tx, id: string, keep: boolean) {
  await tx.$queryRaw`SELECT 1 FROM redact_erased_member(${id}::uuid,${keep})`;
}
export async function erase(tx: Tx, id: string, at: Date, keep: boolean, dir?: string) {
  const user = await tx.user.findUnique({ where: { id } });
  if (!user || id === former) return;
  await tx.award.deleteMany({ where: { subject: id, guest: false } });
  const files: string[] = [];
  const certs = await tx.certificate.findMany({ where: { recipientId: id } });
  for (const cert of certs) {
    if (cert.storagePath) files.push('certificates/' + cert.storagePath);
    await tx.certificate.update({
      where: { id: cert.id },
      data: {
        recipientId: null,
        recipientEmail: cert.id + '@deleted.invalid',
        recipientName: 'Former member',
        metadata: Prisma.DbNull,
        storagePath: null,
        achievement: null,
        errorReason: null,
        revocationReason: null,
      },
    });
  }
  for (const p of await tx.passport.findMany({ where: { userId: id } }))
    if (p.storagePath) files.push('passports/' + p.storagePath);
  await tx.attendanceRecord.deleteMany({ where: { subjectType: 'member', subjectId: id } });
  await tx.idempotencyKey.deleteMany({ where: { userId: id } });
  if (user.enrollmentNo)
    await tx.rosterEntry.deleteMany({
      where: { enrollmentNo: { equals: user.enrollmentNo, mode: 'insensitive' } },
    });
  // Shared work survives handover. This disabled identity has no login credentials or assignments.
  await tx.user.upsert({
    where: { id: former },
    create: {
      id: former,
      status: 'inactive',
      applicant: true,
      name: 'Former contributor',
      email: randomUUID() + '@deleted.invalid',
      passwordHash: '!',
    },
    update: {},
  });
  const authors = { where: { createdById: id }, data: { createdById: former } };
  await tx.task.updateMany(authors);
  await tx.financeEntry.updateMany({ where: { actor: id }, data: { actor: former } });
  await tx.financeEntry.updateMany({ where: { reviewer: id }, data: { reviewer: former } });
  await tx.eventPlan.updateMany({ where: { author: id }, data: { author: former } });
  await tx.taskComment.updateMany({ where: { author: id }, data: { author: former } });
  await tx.workVersion.updateMany({ where: { author: id }, data: { author: former } });
  await tx.$executeRaw`UPDATE work_versions SET decisions=(
    SELECT jsonb_agg(CASE WHEN item->>'actor'=${id} THEN jsonb_set(item,'{actor}',to_jsonb(${former}::text)) ELSE item END ORDER BY n)
    FROM jsonb_array_elements(decisions) WITH ORDINALITY AS d(item,n)
  ) WHERE decisions @> jsonb_build_array(jsonb_build_object('actor',${id}::text))`;
  await tx.checklist.updateMany(authors);
  await tx.checklistRun.updateMany(authors);
  await tx.academicTerm.updateMany(authors);
  await tx.certificateBatch.updateMany(authors);
  await tx.attendanceSession.updateMany(authors);
  await tx.attendanceRecord.updateMany({ where: { markedById: id }, data: { markedById: former } });
  await tx.committeeAsset.updateMany({
    where: { uploadedById: id },
    data: { uploadedById: former },
  });
  await tx.$executeRaw`UPDATE term_snapshots SET snapshot_json=jsonb_set(snapshot_json,'{rosterSnapshot}',
 COALESCE((SELECT jsonb_agg(entry) FROM jsonb_array_elements(snapshot_json->'rosterSnapshot') entry
 WHERE lower(entry->>'memberEmail') IS DISTINCT FROM lower(${user.email})), '[]'::jsonb))
 WHERE jsonb_typeof(snapshot_json->'rosterSnapshot')='array' AND position(lower(${user.email}) in lower(snapshot_json::text))>0`;
  await tx.termSnapshot.updateMany({ where: { capturedById: id }, data: { capturedById: former } });
  await tx.termRollover.updateMany({ where: { executedById: id }, data: { executedById: former } });
  await tx.announcement.updateMany({ where: { actorId: id }, data: { withdrawnAt: at } });
  await tx.membershipApplication.updateMany({
    where: { userId: id, status: 'awaiting_payment' },
    data: { status: 'rejected', decidedAt: at },
  });
  await tx.membershipApplication.updateMany({ where: { userId: id }, data: { reason: null } });
  await tx.lifecycleJob.deleteMany({ where: { key: { startsWith: id + '/' } } });
  await tx.erasure.create({ data: { id, erasedAt: at, files } });
  await tx.user.delete({ where: { id } });
  await redact(tx, id, keep);
  if (dir) await journal(dir, id, at);
}
