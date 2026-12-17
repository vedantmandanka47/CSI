import {
  Injectable,
  HttpException,
  HttpStatus,
  OnModuleDestroy,
  Optional,
} from '@nestjs/common';
import { ErrorCode } from '@csi/shared';
import { PrismaService } from '../../infra/prisma/prisma.service.js';

interface RateLimitRecord {
  timestamps: number[];
}

interface ConsumeResult {
  allowed: boolean;
  remaining: number;
  resetTimeSeconds: number;
}

@Injectable()
export class RateLimiterService implements OnModuleDestroy {
  private readonly store = new Map<string, RateLimitRecord>();
  private readonly cleanupInterval: NodeJS.Timeout | null = null;

  constructor(@Optional() private readonly prisma?: PrismaService) {
    // AUD-PERF-01: Evict stale records every 5 minutes to prevent unbounded growth
    this.cleanupInterval = setInterval(() => {
      void this.evictExpired().catch(() => undefined);
    }, 5 * 60 * 1000);

    if (this.cleanupInterval && typeof this.cleanupInterval.unref === 'function') {
      this.cleanupInterval.unref();
    }
  }

  onModuleDestroy(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
    }
  }

  /**
   * Consumes one token from the rate-limit bucket for `key`.
   * Uses atomic PostgreSQL upsert when PrismaService is available for multi-instance consistency,
   * and falls back to an in-memory sliding window when running without a database (e.g. unit tests).
   */
  private async consume(
    key: string,
    maxRequests: number,
    windowMs: number,
  ): Promise<ConsumeResult> {
    if (this.prisma && typeof this.prisma.$queryRaw === 'function') {
      const now = new Date();
      const nextResetAt = new Date(now.getTime() + windowMs);
      const rows = await this.prisma.$queryRaw<Array<{ count: number; reset_at: Date }>>`
        INSERT INTO "rate_limit_entries" ("key", "count", "reset_at", "updated_at")
        VALUES (${key}, 1, ${nextResetAt}, ${now})
        ON CONFLICT ("key") DO UPDATE SET
          "count" = CASE
            WHEN "rate_limit_entries"."reset_at" <= ${now} THEN 1
            ELSE "rate_limit_entries"."count" + 1
          END,
          "reset_at" = CASE
            WHEN "rate_limit_entries"."reset_at" <= ${now} THEN ${nextResetAt}
            ELSE "rate_limit_entries"."reset_at"
          END,
          "updated_at" = ${now}
        RETURNING "count", "reset_at"
      `;
      const row = rows[0];
      const count = Number(row?.count ?? 1);
      const resetAtMs = row?.reset_at
        ? new Date(row.reset_at).getTime()
        : nextResetAt.getTime();
      const resetTimeSeconds = Math.max(1, Math.ceil((resetAtMs - now.getTime()) / 1000));
      const remaining = Math.max(0, maxRequests - count);

      return {
        allowed: count <= maxRequests,
        remaining,
        resetTimeSeconds,
      };
    }

    const now = Date.now();
    const windowStart = now - windowMs;

    let record = this.store.get(key);
    if (!record) {
      record = { timestamps: [] };
      this.store.set(key, record);
    }

    record.timestamps = record.timestamps.filter((ts) => ts > windowStart);
    const currentCount = record.timestamps.length;
    const resetTimeSeconds = Math.max(1, Math.ceil(windowMs / 1000));
    const remaining = Math.max(0, maxRequests - currentCount - 1);

    if (currentCount >= maxRequests) {
      return {
        allowed: false,
        remaining: 0,
        resetTimeSeconds,
      };
    }

    record.timestamps.push(now);
    return {
      allowed: true,
      remaining,
      resetTimeSeconds,
    };
  }

  /**
   * Asserts rate limit (SEC-05, SEC-06, TASK-045).
   * @param key Unique key (e.g., "login:ip:127.0.0.1" or "forgot:user@gcet.ac.in")
   * @param maxRequests Maximum allowable requests within window
   * @param windowMs Time window in milliseconds
   */
  async assertLimit(key: string, maxRequests: number, windowMs: number): Promise<void> {
    const result = await this.consume(key, maxRequests, windowMs);
    if (!result.allowed) {
      throw new HttpException(
        {
          error: {
            code: ErrorCode.RATE_LIMITED,
            message: 'Too many requests. Please try again later.',
          },
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }

  /**
   * Asserts rate limit and sets rate-limiting HTTP response headers (AUD-ARCH-02, TASK-045).
   */
  async assertLimitWithHeaders(
    key: string,
    maxRequests: number,
    windowMs: number,
    res?: { setHeader?(name: string, value: string): void },
    customMessage?: string,
  ): Promise<void> {
    const result = await this.consume(key, maxRequests, windowMs);

    if (res && typeof res.setHeader === 'function') {
      res.setHeader('X-RateLimit-Limit', maxRequests.toString());
      res.setHeader('X-RateLimit-Remaining', result.remaining.toString());
      res.setHeader('X-RateLimit-Reset', result.resetTimeSeconds.toString());
    }

    if (!result.allowed) {
      if (res && typeof res.setHeader === 'function') {
        res.setHeader('Retry-After', result.resetTimeSeconds.toString());
      }
      throw new HttpException(
        {
          statusCode: HttpStatus.TOO_MANY_REQUESTS,
          code: 'RATE_LIMIT_EXCEEDED',
          message: customMessage || 'Too many requests. Please try again later.',
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }

  /**
   * Resets limit for a specific key (e.g., per-email counter after successful login).
   */
  async reset(key: string): Promise<void> {
    this.store.delete(key);
    if (this.prisma && typeof this.prisma.rateLimitEntry?.deleteMany === 'function') {
      await this.prisma.rateLimitEntry.deleteMany({ where: { key } });
    }
  }

  /**
   * Evicts expired rate-limit entries from the active store.
   * @param maxAgeMs Maximum age before an in-memory key is considered dead (defaults to 1 hour)
   */
  async evictExpired(maxAgeMs: number = 60 * 60 * 1000): Promise<number> {
    if (this.prisma && typeof this.prisma.rateLimitEntry?.deleteMany === 'function') {
      const deleted = await this.prisma.rateLimitEntry.deleteMany({
        where: { resetAt: { lte: new Date() } },
      });
      return deleted.count;
    }

    const now = Date.now();
    const threshold = now - maxAgeMs;
    let evictedCount = 0;

    for (const [key, record] of this.store.entries()) {
      record.timestamps = record.timestamps.filter((ts) => ts > threshold);
      if (record.timestamps.length === 0) {
        this.store.delete(key);
        evictedCount++;
      }
    }

    return evictedCount;
  }

  /**
   * Returns current active number of rate limit keys in the in-memory fallback store.
   */
  getStoreSize(): number {
    return this.store.size;
  }
}
