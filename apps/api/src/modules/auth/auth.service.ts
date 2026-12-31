import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  BadRequestException,
  ForbiddenException,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { randomInt } from 'node:crypto';
import { generateBase32Secret, verifyTotp } from '../../common/crypto/totp.js';
import { encryptAes256Gcm, decryptAes256Gcm } from '../../common/crypto/encryption.js';
import { currentPolicy, needsSecondFactor } from '../../common/utils/account-access.js';
import { env } from '../../config/env.js';
import { PrismaService } from '../../infra/prisma/prisma.service.js';
import { EmailService } from '../../infra/email/email.service.js';
import { DriveWindowsService } from '../admin/drives/drive-windows.service.js';
import { resolveAuthorizedPhotoUrl } from '../../common/utils/photo-consent.util.js';
import {
  SignupPayload,
  LoginPayload,
  CurrentUser,
  RoleCode,
  UserStatus,
  ErrorCode,
  effectiveAccess,
} from '@csi/shared';
import {
  hashPassword,
  verifyPassword,
  generateSecureToken,
  hashToken,
} from '../../common/crypto/tokens.js';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private emailService: EmailService,
    private driveWindowsService: DriveWindowsService,
  ) {}

  /**
   * User Registration / Signup
   */
  async signup(
    payload: SignupPayload,
    ip?: string,
    manual?: {
      actor: string;
      reason: string;
      presidentOnly?: boolean;
      branch?: string | null;
      year?: number | null;
    },
  ): Promise<{ message: string; verificationRequired: boolean; userId: string }> {
    // 1. Enforce active recruitment drive window (TASK-018 / F04)
    const isDriveOpen = await this.driveWindowsService.isDriveOpen('membership');
    if (!isDriveOpen && !manual?.presidentOnly) {
      throw new ForbiddenException({
        code: ErrorCode.DRIVE_CLOSED,
        message: 'Annual student branch membership recruitment drive is currently closed.',
      });
    }

    // Enforce enrollment number format if provided (TASK-018 / F04)
    if (payload.enrollment_no) {
      const enrollmentPattern = /^[0-9A-Za-z]{6,20}$/;
      if (!enrollmentPattern.test(payload.enrollment_no)) {
        throw new BadRequestException({
          code: ErrorCode.INVALID_ENROLLMENT_FORMAT,
          message: 'Enrollment number must be between 6 and 20 alphanumeric characters.',
        });
      }
    }

    const existing = await this.prisma.user.findUnique({
      where: { email: payload.email },
    });

    if (existing) {
      throw new ConflictException({
        code: 'EMAIL_ALREADY_REGISTERED',
        message: 'A user with this email address already exists',
      });
    }

    if (payload.enrollment_no) {
      const existingEnrollment = await this.prisma.user.findFirst({
        where: { enrollmentNo: { equals: payload.enrollment_no, mode: 'insensitive' } },
      });
      if (existingEnrollment) {
        throw new ConflictException({
          code: 'ENROLLMENT_ALREADY_REGISTERED',
          message: 'A user with this enrollment number already exists',
        });
      }
    }

    const passwordHash = await hashPassword(payload.password);
    const token = generateSecureToken();
    const tokenHash = hashToken(token);
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    const result = await this.prisma.$transaction(async (tx) => {
      let officer;
      if (manual) {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(74281903)`;
        const now = new Date();
        officer = await tx.roleAssignment.findFirst({
          where: {
            userId: manual.actor,
            user: {
              status: 'active',
              applicant: false,
              OR: [{ membershipExpiresAt: null }, { membershipExpiresAt: { gt: now } }],
            },
            role: { code: { in: manual.presidentOnly ? ['president'] : ['president', 'vp'] } },
            termStart: { lte: now },
            OR: [{ termEnd: null }, { termEnd: { gt: now } }],
          },
          include: { role: true },
        });
        if (!officer || (await currentPolicy(tx)).membership?.invites === false)
          throw new ForbiddenException();
      }
      const user = await tx.user.create({
        data: {
          applicant: true,
          name: payload.full_name,
          ...(manual?.presidentOnly ? { branch: manual.branch, year: manual.year } : {}),
          email: payload.email,
          enrollmentNo: payload.enrollment_no?.toUpperCase() ?? null,
          phone: payload.phone ?? null,
          passwordHash,
          status: UserStatus.PENDING,
        },
      });

      await tx.verificationToken.create({
        data: {
          userId: user.id,
          tokenHash,
          expiresAt,
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: user.id,
          action: 'AUTH_SIGNUP',
          targetType: 'users',
          targetId: user.id,
          afterJson: { email: user.email, status: user.status },
          ip,
        },
      });

      if (manual && officer)
        await tx.auditLog.create({
          data: {
            actorId: manual.actor,
            action: manual.presidentOnly ? 'PRESIDENT_ACCOUNT_CREATE' : 'MEMBERSHIP_INVITE',
            targetType: 'users',
            targetId: user.id,
            afterJson: { reason: manual.reason, role: officer.role.code },
            ip,
          },
        });
      return { user, token };
    });

    // Send transactional verification email (TASK-003)
    await this.emailService.sendVerificationEmail(
      result.user.email,
      result.user.name,
      result.token,
    );

    return {
      message: 'Registration successful. Please check your email inbox to verify your account.',
      verificationRequired: true,
      userId: result.user.id,
    };
  }

  async resendVerification(email: string) {
    const user = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true, status: true, name: true },
    });
    // Expired tokens are purged. Require a signup or an explicit change to the primary email.
    if (
      user?.status === UserStatus.PENDING &&
      (await this.prisma.auditLog.findFirst({
        where: {
          targetType: 'users',
          targetId: user.id,
          OR: [
            { action: 'AUTH_SIGNUP' },
            {
              action: 'PRESIDENT_PROFILE_EDIT',
              afterJson: { path: ['emailChanged'], equals: true },
            },
          ],
        },
        select: { id: true },
      }))
    ) {
      const token = generateSecureToken();
      await this.prisma.verificationToken.create({
        data: {
          userId: user.id,
          tokenHash: hashToken(token),
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        },
      });
      await this.emailService.sendVerificationEmail(email, user.name, token);
    }
    return { message: 'If verification is pending, check your inbox for a new link.' };
  }

  /**
   * Email Verification
   * Validates single-use token, ensures the account is strictly in PENDING state,
   * atomically transitions account from PENDING to ACTIVE, and marks token as used.
   * Prevents re-activation of rejected or deactivated accounts (TASK-004 / B04 / F03).
   */
  async verifyEmail(token: string, ip?: string): Promise<{ message: string }> {
    const tokenHash = hashToken(token);

    const verification = await this.prisma.verificationToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (!verification || verification.usedAt || verification.expiresAt < new Date()) {
      throw new BadRequestException({
        code: 'INVALID_TOKEN',
        message: 'Verification token is invalid or expired',
      });
    }

    if (!verification.user || verification.user.status !== UserStatus.PENDING) {
      throw new BadRequestException({
        code: 'ACCOUNT_NOT_ELIGIBLE',
        message: 'Account cannot be verified in its current status',
      });
    }

    await this.prisma.$transaction(async (tx) => {
      // 1. Conditionally mark token as consumed (TASK-006 / HR-011 / F34)
      const tokenConsumeResult = await tx.verificationToken.updateMany({
        where: {
          id: verification.id,
          usedAt: null,
          expiresAt: { gt: new Date() },
        },
        data: { usedAt: new Date() },
      });

      if (tokenConsumeResult.count === 0) {
        throw new BadRequestException({
          code: 'INVALID_TOKEN',
          message: 'Verification token is invalid, expired, or already used',
        });
      }

      // 2. Conditionally update user status: ONLY allow transition from PENDING -> ACTIVE (TASK-004)
      const updateResult = await tx.user.updateMany({
        where: {
          id: verification.userId,
          status: UserStatus.PENDING,
        },
        data: { status: UserStatus.ACTIVE },
      });

      if (updateResult.count === 0) {
        throw new BadRequestException({
          code: 'ACCOUNT_NOT_ELIGIBLE',
          message: 'Account cannot be verified in its current status',
        });
      }

      // 3. Immutable audit trail
      await tx.auditLog.create({
        data: {
          actorId: verification.userId,
          action: 'AUTH_EMAIL_VERIFIED',
          targetType: 'users',
          targetId: verification.userId,
          afterJson: { status: UserStatus.ACTIVE },
          ip,
        },
      });
    });

    if (
      verification.user.applicant &&
      (await this.prisma.auditLog.findFirst({
        where: { action: 'MEMBERSHIP_INVITE', targetId: verification.userId },
      }))
    ) {
      await this.forgotPassword(verification.user.email, ip);
      return { message: 'Email verified. Check your inbox for a password setup link.' };
    }
    return { message: 'Email successfully verified. You may now log in.' };
  }

  /**
   * User Credentials Login (Argon2id)
   */
  async login(
    payload: LoginPayload,
    ip?: string,
    userAgent?: string,
  ): Promise<{ user: CurrentUser; sessionToken: string; expiresAt: Date; sessionId: string }> {
    const user = await this.prisma.user.findUnique({
      where: { email: payload.email },
      include: {
        roleAssignments: {
          where: {
            termStart: { lte: new Date() },
            OR: [{ termEnd: null }, { termEnd: { gte: new Date() } }],
          },
          include: { role: true },
        },
      },
    });

    if (!user) {
      await this.prisma.auditLog.create({
        data: {
          action: 'AUTH_LOGIN_FAILURE',
          targetType: 'users',
          beforeJson: { email: payload.email, reason: 'user_not_found' },
          ip,
        },
      });
      throw new UnauthorizedException({
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid email or password',
      });
    }

    const isValidPassword = await verifyPassword(user.passwordHash, payload.password);
    if (!isValidPassword) {
      await this.prisma.auditLog.create({
        data: {
          actorId: user.id,
          action: 'AUTH_LOGIN_FAILURE',
          targetType: 'users',
          targetId: user.id,
          beforeJson: { email: payload.email, reason: 'bad_password' },
          ip,
        },
      });
      throw new UnauthorizedException({
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid email or password',
      });
    }

    if (user.status !== UserStatus.ACTIVE) {
      if (user.status === UserStatus.PENDING) {
        throw new UnauthorizedException({
          code: 'ACCOUNT_PENDING',
          message: 'Account is pending email verification',
        });
      }
      if (user.status === UserStatus.GRADUATED) {
        throw new UnauthorizedException({
          code: 'ACCOUNT_GRADUATED',
          message: 'Account has graduated and is no longer active',
        });
      }
      throw new UnauthorizedException({
        code: 'ACCOUNT_INACTIVE',
        message: 'Account is inactive',
      });
    }

    // Generate Session
    const privileged =
      !user.applicant && needsSecondFactor(user.roleAssignments.map((a) => a.role.code));
    if (privileged) await this.requireFactor(user.id, user.email, payload.otp);
    const sessionToken = generateSecureToken();
    const tokenHash = hashToken(sessionToken);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    const session = await this.prisma.session.create({
      data: {
        userId: user.id,
        tokenHash,
        secondFactorAt: privileged ? new Date() : null,
        ipAddress: ip,
        userAgent,
        expiresAt,
      },
    });

    await this.prisma.auditLog.create({
      data: {
        actorId: user.id,
        action: 'AUTH_LOGIN_SUCCESS',
        targetType: 'sessions',
        targetId: session.id,
        afterJson: { ip, userAgent },
        ip,
      },
    });

    const activeRoles = user.roleAssignments
      .filter(
        (a) =>
          a.role.code !== RoleCode.ADMIN &&
          (!user.membershipExpiresAt ||
            user.membershipExpiresAt > new Date() ||
            a.role.code === 'mentor'),
      )
      .map((ra) => ra.role.code as RoleCode);
    const roles: RoleCode[] = user.applicant
      ? []
      : activeRoles.length > 0 || user.membershipExpiresAt
        ? activeRoles
        : [RoleCode.MEMBER];
    const permissions =
      user.membershipExpiresAt && !roles.length
        ? []
        : effectiveAccess(roles, user.id, await currentPolicy(this.prisma));

    const currentUser: CurrentUser = {
      id: user.id,
      email: user.email,
      name: user.name,
      full_name: user.name,
      applicant: user.applicant,
      status: user.status as UserStatus,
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

    return {
      user: currentUser,
      sessionToken,
      expiresAt,
      sessionId: session.id,
    };
  }

  /**
   * Session Termination / Logout
   */
  async logout(sessionId?: string, userId?: string, ip?: string): Promise<{ message: string }> {
    if (sessionId) {
      await this.prisma.session.updateMany({
        where: { id: sessionId, revokedAt: null },
        data: { revokedAt: new Date() },
      });

      await this.prisma.auditLog.create({
        data: {
          actorId: userId,
          action: 'AUTH_LOGOUT',
          targetType: 'sessions',
          targetId: sessionId,
          ip,
        },
      });
    }

    return { message: 'Successfully logged out' };
  }

  /**
   * Forgot Password — Token Request
   * Generates a single-use password reset token, persists its hash, and logs the request.
   * NEVER returns the raw token in the response (B01 / F01 / CR-002 remediation).
   * Response is strictly uniform to prevent email enumeration.
   */
  async forgotPassword(
    email: string,
    ip?: string,
    useBackup = false,
  ): Promise<{ message: string }> {
    const user = await this.prisma.user.findUnique({
      where: { email },
    });

    // Uniform response to prevent email enumeration
    const genericResponse = {
      message: 'If an account exists with this email, a password reset link has been sent.',
    };

    if (!user || user.status !== UserStatus.ACTIVE) {
      return genericResponse;
    }

    const destination = useBackup
      ? (await this.prisma.accountSecurity.findUnique({ where: { userId: user.id } }))?.backupEmail
      : user.email;
    if (!destination) return genericResponse;

    // Invalidate any existing unused reset tokens for this user before generating a new one
    await this.prisma.passwordResetToken.deleteMany({
      where: { userId: user.id },
    });

    const resetToken = generateSecureToken();
    const tokenHash = hashToken(resetToken);
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await this.prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash,
        expiresAt,
      },
    });

    await this.prisma.auditLog.create({
      data: {
        actorId: user.id,
        action: 'AUTH_PASSWORD_RESET_REQUESTED',
        targetType: 'users',
        targetId: user.id,
        ip,
      },
    });

    // Send transactional password reset email (TASK-003)
    await this.emailService.sendPasswordResetEmail(destination, user.name, resetToken);

    return genericResponse;
  }

  /**
   * Reset Password — Token Consume & Session Invalidation
   */
  async resetPassword(
    token: string,
    newPassword: string,
    ip?: string,
  ): Promise<{ message: string }> {
    const tokenHash = hashToken(token);

    const resetRecord = await this.prisma.passwordResetToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (!resetRecord || resetRecord.usedAt || resetRecord.expiresAt < new Date()) {
      throw new BadRequestException({
        code: 'INVALID_TOKEN',
        message: 'Password reset token is invalid or expired',
      });
    }

    if (resetRecord.user && resetRecord.user.status !== UserStatus.ACTIVE) {
      throw new BadRequestException({
        code: 'ACCOUNT_NOT_ELIGIBLE',
        message: 'Account cannot reset password in its current status',
      });
    }

    const newPasswordHash = await hashPassword(newPassword);

    await this.prisma.$transaction(async (tx) => {
      // 1. Conditionally mark token as consumed (TASK-006 / HR-011 / F34)
      const tokenConsumeResult = await tx.passwordResetToken.updateMany({
        where: {
          id: resetRecord.id,
          usedAt: null,
          expiresAt: { gt: new Date() },
        },
        data: { usedAt: new Date() },
      });

      if (tokenConsumeResult.count === 0) {
        throw new BadRequestException({
          code: 'INVALID_TOKEN',
          message: 'Password reset token is invalid, expired, or already used',
        });
      }

      // 2. Conditionally update user's password: only allow if account is ACTIVE
      const userUpdateResult = await tx.user.updateMany({
        where: {
          id: resetRecord.userId,
          status: UserStatus.ACTIVE,
        },
        data: { passwordHash: newPasswordHash },
      });

      if (userUpdateResult.count === 0) {
        throw new BadRequestException({
          code: 'ACCOUNT_NOT_ELIGIBLE',
          message: 'Account cannot reset password in its current status',
        });
      }

      // 3. SEC-08: Invalidate all active sessions for this user immediately
      await tx.session.updateMany({
        where: { userId: resetRecord.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });

      // 4. Immutable audit log
      await tx.auditLog.create({
        data: {
          actorId: resetRecord.userId,
          action: 'AUTH_PASSWORD_RESET_SUCCESS',
          targetType: 'users',
          targetId: resetRecord.userId,
          ip,
        },
      });
    });

    return { message: 'Password successfully reset. Please log in with your new password.' };
  }

  private async sendCode(to: string, subject: string, code: string) {
    const text =
      'Your CSI GCET code is ' + code + '. It expires in 10 minutes. Never share this code.';
    if (!(await this.emailService.sendMail({ to, subject, text, html: '<p>' + text + '</p>' }))) {
      throw new ServiceUnavailableException('Email delivery unavailable. Please try again later.');
    }
  }

  private async requireFactor(userId: string, email: string, otp?: string) {
    const record = await this.prisma.accountSecurity.findUnique({ where: { userId } });
    const now = Date.now();
    if (
      !record?.totpSecret ||
      (record.lastStep === null && (!record.setupExpires || +record.setupExpires <= now))
    ) {
      const code = generateSecureToken();
      const data = {
        setupHash: hashToken(code),
        setupExpires: new Date(now + 600000),
        totpSecret: null,
      };
      await this.prisma.accountSecurity.upsert({
        where: { userId },
        create: { userId },
        update: {},
      });
      const pending = await this.prisma.accountSecurity.updateMany({
        where: { userId, lastStep: null },
        data,
      });
      if (pending.count === 1) await this.sendCode(email, 'Set up your CSI authenticator', code);
      throw new UnauthorizedException({
        code: 'MFA_SETUP',
        message: 'Enter the setup code sent to your primary email.',
      });
    }
    const step = Math.floor(now / 30000);
    if (
      !otp ||
      !verifyTotp(otp, decryptAes256Gcm(record.totpSecret, env.APP_ENCRYPTION_KEY), 30, 0, now)
    ) {
      throw new UnauthorizedException({
        code: 'MFA_REQUIRED',
        message: 'Enter the current six-digit code from your authenticator.',
      });
    }
    const used = await this.prisma.accountSecurity.updateMany({
      where: {
        userId,
        totpSecret: record.totpSecret,
        OR: [{ lastStep: null }, { lastStep: { lt: step } }],
      },
      data: { lastStep: step, setupExpires: null, setupHash: null },
    });
    if (!used.count)
      throw new UnauthorizedException({
        code: 'MFA_REQUIRED',
        message: 'Use the next authenticator code.',
      });
  }

  async setupFactor(token: string) {
    const secret = generateBase32Secret();
    const updated = await this.prisma.accountSecurity.updateMany({
      where: { setupHash: hashToken(token), setupExpires: { gt: new Date() }, lastStep: null },
      data: { setupHash: null, totpSecret: encryptAes256Gcm(secret, env.APP_ENCRYPTION_KEY) },
    });
    if (!updated.count) throw new BadRequestException('Invalid or expired setup code.');
    return { secret };
  }

  async requestBackup(user: CurrentUser, email: string, password: string) {
    const owner = await this.prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    if (
      email === owner.email.toLowerCase() ||
      !(await verifyPassword(owner.passwordHash, password))
    ) {
      throw new BadRequestException('Check your password and enter a different email address.');
    }
    const code = randomInt(100000, 1000000).toString();
    const data = {
      pendingEmail: email,
      backupHash: hashToken(user.id + ':' + code),
      backupExpires: new Date(Date.now() + 600000),
    };
    await this.prisma.accountSecurity.upsert({
      where: { userId: user.id },
      create: { userId: user.id, ...data },
      update: data,
    });
    await this.sendCode(email, 'Confirm your CSI recovery address', code);
    return { message: 'Check your backup inbox for a six-digit code.' };
  }

  async confirmBackup(userId: string, code: string) {
    const backupHash = hashToken(userId + ':' + code);
    await this.prisma.$transaction(async (tx) => {
      const pending = await tx.accountSecurity.findUnique({ where: { userId } });
      if (!pending?.pendingEmail) throw new BadRequestException('Request a new verification code.');
      const result = await tx.accountSecurity.updateMany({
        where: {
          userId,
          backupHash,
          backupExpires: { gt: new Date() },
          pendingEmail: pending.pendingEmail,
        },
        data: {
          backupEmail: pending.pendingEmail,
          pendingEmail: null,
          backupHash: null,
          backupExpires: null,
        },
      });
      if (!result.count) throw new BadRequestException('Invalid or expired verification code.');
      await tx.passwordResetToken.deleteMany({ where: { userId } });
      await tx.auditLog.create({
        data: {
          actorId: userId,
          action: 'AUTH_BACKUP_VERIFIED',
          targetType: 'users',
          targetId: userId,
        },
      });
    });
    return { message: 'Recovery email verified.' };
  }

  async account(userId: string, sessionId: string) {
    const [security, sessions] = await Promise.all([
      this.prisma.accountSecurity.findUnique({ where: { userId }, select: { backupEmail: true } }),
      this.prisma.session.findMany({
        where: { userId, revokedAt: null, expiresAt: { gt: new Date() } },
        select: { id: true, userAgent: true, createdAt: true, expiresAt: true },
        orderBy: { createdAt: 'desc' },
      }),
    ]);
    return {
      backupEmail: security?.backupEmail ?? null,
      sessions: sessions.map((s) => ({ ...s, current: s.id === sessionId })),
    };
  }

  async revoke(userId: string, id: string) {
    await this.prisma.session.updateMany({
      where: { userId, id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return { message: 'Session ended.' };
  }

  async me(userId: string): Promise<CurrentUser> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        roleAssignments: {
          where: {
            termStart: { lte: new Date() },
            OR: [{ termEnd: null }, { termEnd: { gte: new Date() } }],
          },
          include: { role: true },
        },
      },
    });

    if (!user) {
      throw new NotFoundException({
        code: 'USER_NOT_FOUND',
        message: 'User does not exist',
      });
    }

    const activeRoles = user.roleAssignments
      .filter(
        (a) =>
          a.role.code !== RoleCode.ADMIN &&
          (!user.membershipExpiresAt ||
            user.membershipExpiresAt > new Date() ||
            a.role.code === 'mentor'),
      )
      .map((ra) => ra.role.code as RoleCode);
    const roles: RoleCode[] = user.applicant
      ? []
      : activeRoles.length > 0 || user.membershipExpiresAt
        ? activeRoles
        : [RoleCode.MEMBER];
    const permissions = effectiveAccess(roles, user.id, await currentPolicy(this.prisma));

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      full_name: user.name,
      applicant: user.applicant,
      status: user.status as UserStatus,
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
  }
}
