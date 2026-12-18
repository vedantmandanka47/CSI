import { Module, NestModule, MiddlewareConsumer } from '@nestjs/common';
import { APP_GUARD, APP_FILTER, APP_INTERCEPTOR } from '@nestjs/core';
import { LoggerModule } from 'nestjs-pino';
import { stdSerializers } from 'pino';
import { env } from './config/env.js';
import { sanitizeLogQuery, sanitizeLogUrl } from './common/utils/log-sanitizer.util.js';
import { DenyByDefaultGuard } from './common/guards/deny-by-default.guard.js';
import { CsrfGuard } from './common/guards/csrf.guard.js';
import { GlobalExceptionFilter } from './common/filters/global-exception.filter.js';
import { CacheControlInterceptor } from './common/interceptors/cache-control.interceptor.js';
import { RequestIdMiddleware } from './common/middleware/request-id.middleware.js';
import { AuthMiddleware } from './common/middleware/auth.middleware.js';
import { HealthModule } from './modules/health/health.module.js';
import { RolesModule } from './modules/roles/roles.module.js';
import { CommitteesModule } from './modules/committees/committees.module.js';
import { UsersModule } from './modules/users/users.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { AuditLogsModule } from './modules/audit-logs/audit-logs.module.js';
import { PublicModule } from './modules/public/public.module.js';
import { EventsModule } from './modules/events/events.module.js';
import { AdminModule } from './modules/admin/admin.module.js';
import { IdCardModule } from './modules/id-card/id-card.module.js';
import { AttendanceModule } from './modules/attendance/attendance.module.js';
import { DashboardModule } from './modules/dashboard/dashboard.module.js';
import { VenuesModule } from './modules/venues/venues.module.js';
import { CertificatesModule } from './modules/certificates/certificates.module.js';
import { PassportsModule } from './modules/passports/passports.module.js';
import { WorkspacesModule } from './modules/workspaces/workspaces.module.js';
import { TermsModule } from './modules/terms/terms.module.js';
import { MaintenanceModule } from './modules/maintenance/maintenance.module.js';
import { PrismaModule } from './infra/prisma/prisma.module.js';
import { EmailModule } from './infra/email/email.module.js';
import { StorageModule } from './common/storage/storage.module.js';

@Module({
  imports: [
    LoggerModule.forRoot({
      pinoHttp: {
        level: env.NODE_ENV === 'production' ? 'info' : 'debug',
        transport:
          env.NODE_ENV !== 'production'
            ? {
                target: 'pino-pretty',
                options: {
                  colorize: true,
                  singleLine: true,
                },
              }
            : undefined,
        // SEC-24 & TASK-050: Structured logs with field & URL/query redaction
        serializers: {
          req(req) {
            const serialized = stdSerializers.req(req);
            if (serialized && typeof serialized === 'object') {
              const rawUrl = typeof serialized.url === 'string' ? serialized.url : undefined;
              if (rawUrl !== undefined) {
                serialized.url = sanitizeLogUrl(rawUrl) ?? rawUrl;
              }
              if ('query' in serialized && serialized.query && typeof serialized.query === 'object') {
                (serialized as unknown as Record<string, unknown>).query = sanitizeLogQuery(
                  serialized.query as Record<string, unknown>,
                  rawUrl,
                );
              }
            }
            return serialized;
          },
        },
        redact: {
          paths: [
            'req.headers.authorization',
            'req.headers.cookie',
            'req.headers["x-csrf-token"]',
            'res.headers["set-cookie"]',
            'req.body.password',
            'req.body.new_password',
            'req.body.token',
            'new_password',
            '*.new_password',
            'req.headers["x-xsrf-token"]',
            'password',
            'token',
            'cookie',
            'authorization',
            'phone',
            'email',
            'recipientEmail',
            'password_hash',
            'code_secret',
            '*.password',
            '*.token',
            '*.email',
            '*.recipientEmail',
          ],
          censor: '[REDACTED]',
        },
      },
    }),
    HealthModule,
    RolesModule,
    CommitteesModule,
    UsersModule,
    AuthModule,
    AuditLogsModule,
    PublicModule,
    EventsModule,
    AdminModule,
    IdCardModule,
    AttendanceModule,
    DashboardModule,
    VenuesModule,
    CertificatesModule,
    PassportsModule,
    WorkspacesModule,
    TermsModule,
    MaintenanceModule,
    PrismaModule,
    EmailModule,
    StorageModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: CsrfGuard,
    },
    {
      provide: APP_GUARD,
      useClass: DenyByDefaultGuard,
    },
    {
      provide: APP_FILTER,
      useClass: GlobalExceptionFilter,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: CacheControlInterceptor,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(RequestIdMiddleware, AuthMiddleware).forRoutes('*');
  }
}
