import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  ForbiddenException,
  Get,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  ServiceUnavailableException,
  StreamableFile,
} from '@nestjs/common';
import {
  CurrentUser,
  defaultLifecycle,
  EmailSchema,
  PasswordSchema,
  PermissionCode,
} from '@csi/shared';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { NoStore, ReqUser, RequirePermission } from '../../common/decorators/index.js';
import { generateSecureToken, hashPassword, hashToken } from '../../common/crypto/tokens.js';
import { currentPolicy } from '../../common/utils/account-access.js';
import { csv } from '../../common/utils/spreadsheet.js';
import { EmailService } from '../../infra/email/email.service.js';
import { PrismaService } from '../../infra/prisma/prisma.service.js';
import { erase, former } from '../maintenance/erasure.js';

const reason = z.string().trim().min(3).max(255);
const profile = z
  .object({
    name: z.string().trim().min(2).max(100),
    email: EmailSchema,
    enrollment_no: z
      .string()
      .trim()
      .regex(/^[a-z0-9]{6,20}$/i)
      .toUpperCase()
      .nullable(),
    phone: z.string().trim().max(20).nullable(),
    branch: z.string().trim().max(50).nullable(),
    year: z.number().int().min(1).max(4).nullable(),
    reason,
  })
  .strict();
type Tx = Prisma.TransactionClient;

@NoStore()
@RequirePermission(PermissionCode.ROSTER_MANAGE)
@Controller('users')
export class PresidentAccountsController {
  constructor(
    private db: PrismaService,
    private mail: EmailService,
  ) {}

  private async authorized<T>(actor: CurrentUser, fn: (tx: Tx, now: Date) => Promise<T>) {
    if (!actor.roles.includes('president')) throw new ForbiddenException();
    return this.db.$transaction(
      async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(74281903)`;
        const now = new Date();
        const current = await tx.roleAssignment.findFirst({
          where: {
            userId: actor.id,
            role: { code: 'president' },
            termStart: { lte: now },
            OR: [{ termEnd: null }, { termEnd: { gt: now } }],
            user: {
              status: 'active',
              applicant: false,
              OR: [{ membershipExpiresAt: null }, { membershipExpiresAt: { gt: now } }],
            },
          },
          select: { id: true },
        });
        if (!current) throw new ForbiddenException();
        return fn(tx, now);
      },
      { timeout: 30000 },
    );
  }
  private async target(tx: Tx, actor: CurrentUser, id: string, now: Date) {
    if (id === actor.id || id === former)
      throw new ForbiddenException('This account is protected.');
    const target = await tx.user.findUnique({
      where: { id },
      select: {
        email: true,
        status: true,
        enrollmentNo: true,
        security: { select: { backupEmail: true } },
        roleAssignments: {
          where: { OR: [{ termEnd: null }, { termEnd: { gt: now } }] },
          select: { role: { select: { code: true } } },
        },
      },
    });
    if (!target) throw new NotFoundException();
    if (target.roleAssignments.some((a) => a.role.code === 'president'))
      throw new ForbiddenException('Use presidential handover first.');
    return target;
  }
  private async invalidate(tx: Tx, userId: string) {
    await tx.session.deleteMany({ where: { userId } });
    await tx.passwordResetToken.deleteMany({ where: { userId } });
    await tx.accountSecurity.updateMany({
      where: { userId },
      data: {
        setupHash: null,
        setupExpires: null,
        pendingEmail: null,
        backupHash: null,
        backupExpires: null,
      },
    });
  }
  @Get('directory/members.csv')
  async download(@ReqUser() actor: CurrentUser) {
    const members = await this.authorized(actor, async (tx, now) => {
      const rows = await tx.user.findMany({
        where: { applicant: false, id: { not: former } },
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
        select: {
          name: true,
          email: true,
          enrollmentNo: true,
          phone: true,
          branch: true,
          year: true,
          status: true,
          membershipExpiresAt: true,
          roleAssignments: {
            where: { termStart: { lte: now }, OR: [{ termEnd: null }, { termEnd: { gt: now } }] },
            select: { role: { select: { code: true } }, committee: { select: { name: true } } },
          },
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          action: 'MEMBER_CSV_EXPORT',
          targetType: 'users',
          afterJson: { count: rows.length },
        },
      });
      return rows;
    });
    return new StreamableFile(
      csv([
        [
          'Name',
          'Enrollment',
          'Email',
          'Phone',
          'Branch',
          'Year',
          'Status',
          'Membership expiry (UTC)',
          'Roles',
          'Committee',
        ],
        ...members.map((m) => [
          m.name,
          m.enrollmentNo ?? '',
          m.email,
          m.phone ?? '',
          m.branch ?? '',
          String(m.year ?? ''),
          m.status,
          m.membershipExpiresAt?.toISOString() ?? '',
          m.roleAssignments.map((a) => a.role.code).join(', '),
          m.roleAssignments
            .map((a) => a.committee?.name)
            .filter(Boolean)
            .join(', '),
        ]),
      ]),
      { type: 'text/csv; charset=utf-8', disposition: 'attachment; filename="members.csv"' },
    );
  }
  @Patch(':id/profile')
  async edit(
    @ReqUser() actor: CurrentUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() input: unknown,
  ) {
    const changes = profile.parse(input);
    const verification = await this.authorized(actor, async (tx, now) => {
      const old = await this.target(tx, actor, id, now);
      const emailChanged = old.email.toLowerCase() !== changes.email;
      if (old.enrollmentNo && !changes.enrollment_no)
        throw new BadRequestException('An existing enrollment number cannot be cleared.');
      if (
        emailChanged &&
        (!['active', 'pending'].includes(old.status) ||
          old.security?.backupEmail?.toLowerCase() === changes.email)
      )
        throw new ConflictException('Use a different address on an active or pending account.');
      const duplicate = await tx.user.findFirst({
        where: {
          id: { not: id },
          OR: [
            { email: changes.email },
            ...(changes.enrollment_no
              ? [{ enrollmentNo: { equals: changes.enrollment_no, mode: 'insensitive' as const } }]
              : []),
          ],
        },
        select: { id: true },
      });
      if (duplicate) throw new ConflictException('Email or enrollment already in use.');
      await tx.user.update({
        where: { id },
        data: {
          name: changes.name,
          email: changes.email,
          phone: changes.phone,
          year: changes.year,
          branch: changes.branch,
          enrollmentNo: changes.enrollment_no,
          ...(emailChanged ? { status: 'pending' } : {}),
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          action: 'PRESIDENT_PROFILE_EDIT',
          targetType: 'users',
          targetId: id,
          afterJson: { reason: changes.reason, emailChanged },
        },
      });
      if (!emailChanged) return null;
      await this.invalidate(tx, id);
      await tx.verificationToken.deleteMany({ where: { userId: id } });
      const token = generateSecureToken();
      await tx.verificationToken.create({
        data: { userId: id, tokenHash: hashToken(token), expiresAt: new Date(+now + 86400000) },
      });
      return token;
    });
    if (verification)
      await this.mail.sendVerificationEmail(changes.email, changes.name, verification);
    return { verificationRequired: !!verification };
  }
  @Post(':id/password')
  async password(
    @ReqUser() actor: CurrentUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() input: unknown,
  ) {
    const data = z.object({ password: PasswordSchema, reason }).strict().parse(input);
    await this.authorized(actor, async (tx, now) => {
      await this.target(tx, actor, id, now);
      await tx.user.update({
        where: { id },
        data: { passwordHash: await hashPassword(data.password) },
      });
      await this.invalidate(tx, id);
      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          action: 'PRESIDENT_PASSWORD_CHANGE',
          targetType: 'users',
          targetId: id,
          afterJson: { reason: data.reason },
        },
      });
    });
    return { updated: true };
  }
  @Post(':id/erase')
  async remove(
    @ReqUser() actor: CurrentUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() input: unknown,
  ) {
    const data = z.object({ email: EmailSchema, reason }).strict().parse(input);
    await this.authorized(actor, async (tx, now) => {
      const target = await this.target(tx, actor, id, now);
      if (target.email.toLowerCase() !== data.email)
        throw new ConflictException('Confirm the current account email.');
      if (
        target.roleAssignments.some((a) => a.role.code === 'mentor') ||
        (await tx.membershipApplication.findFirst({
          where: { userId: id, status: { in: ['paid', 'refund_due'] } },
          select: { id: true },
        }))
      )
        throw new ConflictException('Resolve the Mentor appointment or outstanding payment first.');
      const dir = process.env.CSI_LIFECYCLE_DIR;
      if (!dir)
        throw new ServiceUnavailableException(
          'The erasure journal must be configured before deletion.',
        );
      const rules = (await currentPolicy(tx)).lifecycle ?? defaultLifecycle;
      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          action: 'PRESIDENT_ACCOUNT_DELETE',
          targetType: 'users',
          targetId: id,
          afterJson: { reason: data.reason },
        },
      });
      await erase(tx, id, now, rules.auditMonth, dir);
    });
    return { deleted: true };
  }
}
