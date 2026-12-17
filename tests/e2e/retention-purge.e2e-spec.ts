import { PrismaClient } from '@prisma/client';
import { assertStrictTestDatabase } from '../../apps/api/src/common/guards/test-db-guard.js';
import { executeRetentionPurge } from '../../scripts/maintenance/run-retention-purge.js';

describe('DPDP Retention Purge Runner (E2E) (TASK-041 / B05 / CR-004)', () => {
  let prisma: PrismaClient;

  beforeAll(async () => {
    prisma = new PrismaClient();
    await assertStrictTestDatabase(prisma);

    await prisma.eventGuest.deleteMany({});
    await prisma.event.deleteMany({});
    await prisma.idempotencyKey.deleteMany({});
  });

  afterAll(async () => {
    await prisma.eventGuest.deleteMany({});
    await prisma.event.deleteMany({});
    await prisma.idempotencyKey.deleteMany({});
    await prisma.$disconnect();
  });

  it('anonymizes concluded event guests cleanly against migrated PostgreSQL schema without updated_at SQL error', async () => {
    const now = new Date();
    const expiredAt = new Date(now.getTime() - 120 * 24 * 60 * 60 * 1000); // 120 days ago
    const recentAt = new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000); // 5 days ago

    const expiredEvent = await prisma.event.create({
      data: {
        title: 'Concluded Workshop 2025',
        slug: `concluded-workshop-${Date.now()}`,
        description: 'Expired retention window event',
        category: 'workshop',
        state: 'completed',
        startsAt: new Date(expiredAt.getTime() - 3600 * 1000),
        endsAt: expiredAt,
      },
    });

    const recentEvent = await prisma.event.create({
      data: {
        title: 'Recent Workshop 2026',
        slug: `recent-workshop-${Date.now()}`,
        description: 'Within retention window event',
        category: 'workshop',
        state: 'completed',
        startsAt: new Date(recentAt.getTime() - 3600 * 1000),
        endsAt: recentAt,
      },
    });

    const expiredGuest = await prisma.eventGuest.create({
      data: {
        eventId: expiredEvent.id,
        name: 'Priya Patel',
        email: 'priya.expired@external.edu',
        college: 'External Engineering College',
        phone: '9876543210',
        status: 'registered',
      },
    });

    const recentGuest = await prisma.eventGuest.create({
      data: {
        eventId: recentEvent.id,
        name: 'Rahul Verma',
        email: 'rahul.recent@external.edu',
        college: 'External Engineering College',
        phone: '9876500000',
        status: 'registered',
      },
    });

    const expiredIdemKey = await prisma.idempotencyKey.create({
      data: {
        key: `expired-idem-${Date.now()}`,
        route: '/api/certificates/batches',
        requestHash: 'hash123',
        expiresAt: new Date(now.getTime() - 60 * 1000),
      },
    });

    const result = await executeRetentionPurge(prisma, 90, now);

    expect(result.guestsAnonymized).toBe(1);
    expect(result.idempotencyKeysPurged).toBeGreaterThanOrEqual(1);

    const updatedExpiredGuest = await prisma.eventGuest.findUnique({
      where: { id: expiredGuest.id },
    });
    expect(updatedExpiredGuest?.name).toBe('Anonymized Guest');
    expect(updatedExpiredGuest?.email).toBe(`anonymized-${expiredGuest.id}@anonymized.local`);
    expect(updatedExpiredGuest?.college).toBe('Anonymized');
    expect(updatedExpiredGuest?.phone).toBe('0000000000');
    expect(updatedExpiredGuest?.status).toBe('anonymized');

    const untouchedRecentGuest = await prisma.eventGuest.findUnique({
      where: { id: recentGuest.id },
    });
    expect(untouchedRecentGuest?.name).toBe('Rahul Verma');
    expect(untouchedRecentGuest?.email).toBe('rahul.recent@external.edu');
    expect(untouchedRecentGuest?.status).toBe('registered');

    const deletedIdem = await prisma.idempotencyKey.findUnique({
      where: { id: expiredIdemKey.id },
    });
    expect(deletedIdem).toBeNull();

    const auditEntry = await prisma.auditLog.findFirst({
      where: { action: 'DPDP_RETENTION_PURGE' },
      orderBy: { createdAt: 'desc' },
    });
    expect(auditEntry).not.toBeNull();
  });
});
