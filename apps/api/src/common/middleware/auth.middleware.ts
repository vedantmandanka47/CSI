import { Injectable, NestMiddleware, Logger } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { PrismaService } from '../../infra/prisma/prisma.service.js';
import { hashToken } from '../crypto/tokens.js';
import { currentPolicy, needsSecondFactor } from '../utils/account-access.js';
import { RoleCode, effectiveAccess } from '@csi/shared';
import { resolveAuthorizedPhotoUrl } from '../utils/photo-consent.util.js';
import {
  buildActiveRoleAssignmentWhere,
  extractActiveRoleCodes,
} from '../utils/role-tenure.util.js';

@Injectable()
export class AuthMiddleware implements NestMiddleware {
  private readonly logger = new Logger(AuthMiddleware.name);

  constructor(private prisma: PrismaService) {}

  async use(req: Request, _res: Response, next: NextFunction): Promise<void> {
    try {
      const token = this.extractToken(req);
      if (!token) {
        return next();
      }

      const now = new Date();
      const tokenHash = hashToken(token);
      const session = await this.prisma.session.findUnique({
        where: { tokenHash },
        include: {
          user: {
            include: {
              roleAssignments: {
                where: buildActiveRoleAssignmentWhere(now),
                include: { role: true },
              },
            },
          },
        },
      });

      if (!session || session.revokedAt || session.expiresAt < now) {
        return next();
      }

      const user = session.user;
      if (!user || user.status !== 'active') {
        return next();
      }

      const roles = user.applicant
        ? []
        : (extractActiveRoleCodes(
            user.roleAssignments.filter(
              (a) =>
                a.role.code !== RoleCode.ADMIN &&
                (!user.membershipExpiresAt ||
                  user.membershipExpiresAt > now ||
                  a.role.code === 'mentor'),
            ),
            now,
            {
              fallbackToMember: !user.membershipExpiresAt,
            },
          ) as RoleCode[]);
      if (needsSecondFactor(roles) && !session.secondFactorAt) return next();
      const policy = await currentPolicy(this.prisma);
      if (user.membershipExpiresAt && user.membershipExpiresAt <= now && !roles.length)
        Object.assign(req, { recoveryOnly: true });
      const permissions =
        user.membershipExpiresAt && !roles.length ? [] : effectiveAccess(roles, user.id, policy);
      if (
        !roles.includes(RoleCode.PRESIDENT) &&
        (policy.hiddenCommittees.length || policy.uploadsOff.length)
      ) {
        const { hiddenCommittees, uploadsOff } = policy;
        const teams = await this.prisma.committee.findMany({
          where: { id: { in: [...hiddenCommittees, ...uploadsOff] } },
          select: { code: true, id: true },
        });
        Object.assign(req, {
          workspaceBlocks: teams.filter((t) => hiddenCommittees.includes(t.id)).map((t) => t.code),
          uploadBlocks: teams.filter((t) => uploadsOff.includes(t.id)).map((t) => t.code),
        });
      }

      const reqWithAuth = req as Request & { user?: unknown; sessionId?: string };
      reqWithAuth.user = {
        id: user.id,
        applicant: user.applicant,
        email: user.email,
        full_name: user.name,
        status: user.status,
        enrollment_no: user.enrollmentNo,
        avatar_url: resolveAuthorizedPhotoUrl({
          photo: user.photo,
          photoConsent: user.photoConsent,
          targetUserId: user.id,
          viewerUserId: user.id,
          allowSelf: true,
        }),
        roles,
        permissions,
      };
      reqWithAuth.sessionId = session.id;
    } catch (err: unknown) {
      // AUD-SEC-04: Log diagnostic context without leaking sensitive credentials
      const reqId = (req.headers['x-request-id'] as string) || 'unknown';
      this.logger.warn(`[Request ${reqId}] Session retrieval exception: ${(err as Error).message}`);
      // Leaves req.user undefined; handled fail-closed by DenyByDefaultGuard
    }
    next();
  }

  private extractToken(req: Request): string | null {
    if (req.cookies && req.cookies['csi_session']) {
      return req.cookies['csi_session'];
    }
    const authHeader = req.headers['authorization'];
    if (authHeader && authHeader.startsWith('Bearer ')) {
      return authHeader.substring(7).trim();
    }
    return null;
  }
}
