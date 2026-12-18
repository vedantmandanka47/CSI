import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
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
  computeEffectivePermissions,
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
  ): Promise<{ message: string; verificationRequired: boolean; userId: string }> {
    // 1. Enforce active recruitment drive window (TASK-018 / F04)
    const isDriveOpen = await this.driveWindowsService.isDriveOpen('membership');
    if (!isDriveOpen) {
      throw new ForbiddenException({
        code: ErrorCode.DRIVE_CLOSED,
        message: 'Annual student branch membership recruitment drive is currently closed.',
      });
    }

    // 2. Enforce institutional email domain (TASK-018 / F04)
    const institutionalDomainPattern = /^[a-zA-Z0-9._%+-]+@(gcet\.edu\.in|gcet\.ac\.in)$/i;
    if (!institutionalDomainPattern.test(payload.email)) {
      throw new BadRequestException({
        code: ErrorCode.INVALID_INSTITUTIONAL_EMAIL,
        message: 'Registration requires a valid GCET institutional email address (@gcet.edu.in or @gcet.ac.in).',
      });
    }

    // 3. Enforce enrollment number format if provided (TASK-018 / F04)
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
        where: { enrollmentNo: payload.enrollment_no },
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

    const memberRole = await this.prisma.role.findUnique({
      where: { code: RoleCode.MEMBER },
    });

    const result = await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name: payload.full_name,
          email: payload.email,
          enrollmentNo: payload.enrollment_no ?? null,
          phone: payload.phone ?? null,
          passwordHash,
          status: UserStatus.PENDING,
        },
      });

      if (memberRole) {
        await tx.roleAssignment.create({
          data: {
            userId: user.id,
            roleId: memberRole.id,
          },
        });
      }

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
    // Expired tokens are purged. Only self-registered accounts may activate by email.
    if (
      user?.status === UserStatus.PENDING &&
      (await this.prisma.auditLog.findFirst({
        where: { action: 'AUTH_SIGNUP', targetType: 'users', targetId: user.id },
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
    const sessionToken = generateSecureToken();
    const tokenHash = hashToken(sessionToken);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    const session = await this.prisma.session.create({
      data: {
        userId: user.id,
        tokenHash,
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

    const activeRoles = user.roleAssignments.map((ra) => ra.role.code as RoleCode);
    const roles: RoleCode[] = activeRoles.length > 0 ? activeRoles : [RoleCode.MEMBER];
    const permissions = Array.from(computeEffectivePermissions(roles));

    const currentUser: CurrentUser = {
      id: user.id,
      email: user.email,
      name: user.name,
      full_name: user.name,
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
    await this.emailService.sendPasswordResetEmail(
      user.email,
      user.name,
      resetToken,
    );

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

  /**
   * Current User Query
   */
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

    const activeRoles = user.roleAssignments.map((ra) => ra.role.code as RoleCode);
    const roles: RoleCode[] = activeRoles.length > 0 ? activeRoles : [RoleCode.MEMBER];
    const permissions = Array.from(computeEffectivePermissions(roles));

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      full_name: user.name,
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
