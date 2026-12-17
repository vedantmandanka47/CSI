import { HttpException, HttpStatus } from '@nestjs/common';
import { RateLimiterService } from '../../../../../apps/api/src/common/services/rate-limiter.service.js';
import type { PrismaService } from '../../../../../apps/api/src/infra/prisma/prisma.service.js';

describe('RateLimiterService (SEC-05, SEC-06, AUD-PERF-01, TASK-045)', () => {
  let service: RateLimiterService;

  beforeEach(() => {
    service = new RateLimiterService();
  });

  afterEach(() => {
    service.onModuleDestroy();
  });

  it('allows requests within threshold', async () => {
    await expect(
      (async () => {
        await service.assertLimit('test-key', 3, 10000);
        await service.assertLimit('test-key', 3, 10000);
        await service.assertLimit('test-key', 3, 10000);
      })(),
    ).resolves.not.toThrow();
  });

  it('throws 429 TOO_MANY_REQUESTS when limit is exceeded', async () => {
    await service.assertLimit('ip-1', 2, 10000);
    await service.assertLimit('ip-1', 2, 10000);

    await expect(service.assertLimit('ip-1', 2, 10000)).rejects.toThrow(HttpException);
    try {
      await service.assertLimit('ip-1', 2, 10000);
    } catch (err: unknown) {
      const httpErr = err as HttpException;
      expect(httpErr.getStatus()).toBe(HttpStatus.TOO_MANY_REQUESTS);
      const res = httpErr.getResponse() as Record<string, unknown>;
      expect(res.error).toEqual({
        code: 'RATE_LIMITED',
        message: 'Too many requests. Please try again later.',
      });
    }
  });

  it('resets limit on command', async () => {
    await service.assertLimit('ip-reset', 1, 10000);
    await expect(service.assertLimit('ip-reset', 1, 10000)).rejects.toThrow(HttpException);

    await service.reset('ip-reset');
    await expect(service.assertLimit('ip-reset', 1, 10000)).resolves.not.toThrow();
  });

  it('evicts expired keys and prevents unbounded in-memory store growth (AUD-PERF-01)', async () => {
    await service.assertLimit('stale-key-1', 5, 1000);
    await service.assertLimit('stale-key-2', 5, 1000);
    expect(service.getStoreSize()).toBe(2);

    // Evict keys with age threshold of -1 ms (all existing records are older)
    const evicted = await service.evictExpired(-1);
    expect(evicted).toBe(2);
    expect(service.getStoreSize()).toBe(0);
  });

  it('uses PostgreSQL atomic upsert when PrismaService is available (TASK-045)', async () => {
    const mockPrisma = {
      $queryRaw: jest
        .fn()
        .mockResolvedValueOnce([{ count: 1, reset_at: new Date(Date.now() + 60_000) }])
        .mockResolvedValueOnce([{ count: 2, reset_at: new Date(Date.now() + 60_000) }]),
      rateLimitEntry: {
        deleteMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
    } as unknown as PrismaService;

    const dbService = new RateLimiterService(mockPrisma);
    try {
      await expect(dbService.assertLimit('login:ip:1.2.3.4', 1, 60_000)).resolves.not.toThrow();
      await expect(dbService.assertLimit('login:ip:1.2.3.4', 1, 60_000)).rejects.toThrow(
        HttpException,
      );

      await dbService.reset('login:email:a@gcet.ac.in');
      expect(mockPrisma.rateLimitEntry.deleteMany).toHaveBeenCalledWith({
        where: { key: 'login:email:a@gcet.ac.in' },
      });
    } finally {
      dbService.onModuleDestroy();
    }
  });
});
