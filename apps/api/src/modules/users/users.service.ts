import { former } from '../maintenance/erasure.js';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../infra/prisma/prisma.service.js';
import { resolveAuthorizedPhotoUrl } from '../../common/utils/photo-consent.util.js';
import {
  buildActiveRoleAssignmentWhere,
  extractActiveRoleCodes,
} from '../../common/utils/role-tenure.util.js';
import { UserQuery, UserSummary, UserDetail, UserStatus, PaginationMeta } from '@csi/shared';
import { Prisma } from '@prisma/client';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: UserQuery): Promise<{ data: UserSummary[]; meta: PaginationMeta }> {
    const page = query.page || 1;
    const perPage = query.per_page || 20;
    const skip = (page - 1) * perPage;

    const where: Prisma.UserWhereInput = { id: { not: former } };

    if (query.status) {
      where.status = query.status;
    }

    if (query.q) {
      const q = query.q.trim();
      where.OR = [
        { name: { contains: q, mode: 'insensitive' } },
        { email: { contains: q, mode: 'insensitive' } },
        { enrollmentNo: { contains: q, mode: 'insensitive' } },
      ];
    }

    if (query.role) {
      where.roleAssignments = {
        some: {
          role: { code: query.role },
          ...buildActiveRoleAssignmentWhere(),
        },
      };
    }

    if (query.committee) {
      where.roleAssignments = {
        some: {
          committee: { code: query.committee },
          ...buildActiveRoleAssignmentWhere(),
        },
      };
    }

    const [total, users] = await Promise.all([
      this.prisma.user.count({ where }),
      this.prisma.user.findMany({
        where,
        skip,
        take: perPage,
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      }),
    ]);

    const data: UserSummary[] = users.map((u) => ({
      id: u.id,
      applicant: u.applicant,
      membership_expires_at: u.membershipExpiresAt?.toISOString() ?? null,
      enrollment_no: u.enrollmentNo,
      name: u.name,
      full_name: u.name,
      email: u.email,
      phone: u.phone,
      branch: u.branch,
      year: u.year,
      photo: resolveAuthorizedPhotoUrl({ photo: u.photo, photoConsent: u.photoConsent }),
      photo_consent: u.photoConsent,
      status: u.status as UserStatus,
      created_at: u.createdAt.toISOString(),
    }));

    return {
      data,
      meta: {
        page,
        per_page: perPage,
        total,
        total_pages: Math.ceil(total / perPage),
      },
    };
  }

  async findById(id: string): Promise<UserDetail> {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: {
        roleAssignments: {
          include: {
            role: true,
            committee: true,
          },
          orderBy: { termStart: 'desc' },
        },
      },
    });

    if (!user) {
      throw new NotFoundException(`User with id '${id}' not found`);
    }

    const effectiveRoles = extractActiveRoleCodes(user.roleAssignments, new Date());

    return {
      id: user.id,
      enrollment_no: user.enrollmentNo,
      name: user.name,
      full_name: user.name,
      email: user.email,
      phone: user.phone,
      branch: user.branch,
      year: user.year,
      photo: resolveAuthorizedPhotoUrl({ photo: user.photo, photoConsent: user.photoConsent }),
      photo_consent: user.photoConsent,
      status: user.status as UserStatus,
      created_at: user.createdAt.toISOString(),
      effective_roles: effectiveRoles,
      role_assignments: user.roleAssignments.map((ra) => ({
        id: ra.id,
        role_id: ra.roleId,
        role_code: ra.role.code,
        role_name: ra.role.name,
        committee_id: ra.committeeId,
        committee_code: ra.committee ? ra.committee.code : null,
        committee_name: ra.committee ? ra.committee.name : null,
        term_start: ra.termStart.toISOString(),
        term_end: ra.termEnd ? ra.termEnd.toISOString() : null,
      })),
    };
  }

  async updatePhotoConsent(
    id: string,
    photoConsent: boolean,
    actorId?: string,
  ): Promise<UserDetail> {
    const existing = await this.prisma.user.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException(`User with id '${id}' not found`);
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.update({
        where: { id },
        data: { photoConsent },
        include: {
          roleAssignments: {
            include: { role: true, committee: true },
            orderBy: { termStart: 'desc' },
          },
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: actorId || null,
          action: 'USER_PHOTO_CONSENT_UPDATE',
          targetType: 'users',
          targetId: id,
          beforeJson: { photo_consent: existing.photoConsent },
          afterJson: { photo_consent: photoConsent },
        },
      });

      return user;
    });

    const effectiveRoles = extractActiveRoleCodes(updated.roleAssignments, new Date());

    return {
      id: updated.id,
      enrollment_no: updated.enrollmentNo,
      name: updated.name,
      full_name: updated.name,
      email: updated.email,
      phone: updated.phone,
      branch: updated.branch,
      year: updated.year,
      photo: resolveAuthorizedPhotoUrl({
        photo: updated.photo,
        photoConsent: updated.photoConsent,
      }),
      photo_consent: updated.photoConsent,
      status: updated.status as UserStatus,
      created_at: updated.createdAt.toISOString(),
      effective_roles: effectiveRoles,
      role_assignments: updated.roleAssignments.map((ra) => ({
        id: ra.id,
        role_id: ra.roleId,
        role_code: ra.role.code,
        role_name: ra.role.name,
        committee_id: ra.committeeId,
        committee_code: ra.committee ? ra.committee.code : null,
        committee_name: ra.committee ? ra.committee.name : null,
        term_start: ra.termStart.toISOString(),
        term_end: ra.termEnd ? ra.termEnd.toISOString() : null,
      })),
    };
  }

  async updateStatus(
    id: string,
    status: UserStatus,
    actorId?: string,
    reason?: string,
  ): Promise<UserSummary> {
    const updated = await this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(74281903)`;
      const existing = await tx.user.findUnique({
        where: { id },
        include: { roleAssignments: { include: { role: true } } },
      });

      if (!existing) {
        throw new NotFoundException(`User with id '${id}' not found`);
      }

      if (!reason?.trim() || reason.length > 255)
        throw new BadRequestException('Provide a reason of up to 255 characters.');
      if (
        id === actorId ||
        existing.applicant ||
        existing.status === 'pending' ||
        status === 'pending' ||
        existing.roleAssignments.some(
          (a) => a.role.code === 'president' && (!a.termEnd || a.termEnd > new Date()),
        )
      ) {
        throw new ForbiddenException('Cannot change this account through suspension controls.');
      }

      const user = await tx.user.update({
        where: { id },
        data: { status },
      });

      // TASK-004 / B04 / F03: Revoke all outstanding tokens and active sessions if deactivated or graduated
      if (status === UserStatus.INACTIVE || status === UserStatus.GRADUATED) {
        await tx.verificationToken.deleteMany({
          where: { userId: id },
        });
        await tx.passwordResetToken.deleteMany({
          where: { userId: id },
        });
        await tx.session.deleteMany({
          where: { userId: id },
        });
      }

      // Write immutable audit log entry
      await tx.auditLog.create({
        data: {
          actorId: actorId || null,
          action: 'USER_STATUS_UPDATE',
          targetType: 'users',
          targetId: id,
          beforeJson: { status: existing.status },
          afterJson: { status, reason: reason || null },
        },
      });

      return user;
    });

    return {
      id: updated.id,
      enrollment_no: updated.enrollmentNo,
      name: updated.name,
      email: updated.email,
      phone: updated.phone,
      branch: updated.branch,
      year: updated.year,
      photo: resolveAuthorizedPhotoUrl({
        photo: updated.photo,
        photoConsent: updated.photoConsent,
      }),
      photo_consent: updated.photoConsent,
      status: updated.status as UserStatus,
      created_at: updated.createdAt.toISOString(),
    };
  }
}
