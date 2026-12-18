import { AuthMailService } from '../../../../../apps/api/src/modules/auth/auth-mail.service.js';
import { Test, TestingModule } from '@nestjs/testing';
import {
  ConflictException,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { AuthService } from '../../../../../apps/api/src/modules/auth/auth.service.js';
import { PrismaService } from '../../../../../apps/api/src/infra/prisma/prisma.service.js';
import { RoleCode, UserStatus } from '@csi/shared';
import { hashPassword, generateSecureToken, hashToken } from '../../../../../apps/api/src/common/crypto/tokens.js';

describe('AuthService (Phase 1 M3)', () => {
  let service: AuthService;
  const send = jest.fn();
  let mockPrisma: {
    user: {
      findUnique: jest.Mock;
      findFirst: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      updateMany: jest.Mock;
    };
    role: {
      findUnique: jest.Mock;
    };
    roleAssignment: {
      create: jest.Mock;
    };
    verificationToken: {
      create: jest.Mock;
      findUnique: jest.Mock;
      updateMany: jest.Mock;
    };
    passwordResetToken: {
      create: jest.Mock;
      findUnique: jest.Mock;
      updateMany: jest.Mock;
    };
    session: {
      create: jest.Mock;
      findUnique: jest.Mock;
      updateMany: jest.Mock;
    };
    auditLog: {
      findFirst: jest.Mock;
      create: jest.Mock;
    };
    $transaction: jest.Mock;
  };

  beforeEach(async () => {
    send.mockClear();
    mockPrisma = {
      user: {
        findUnique: jest.fn(),
        findFirst: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      role: {
        findUnique: jest.fn(),
      },
      roleAssignment: {
        create: jest.fn(),
      },
      verificationToken: {
        create: jest.fn(),
        findUnique: jest.fn(),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      passwordResetToken: {
        create: jest.fn(),
        findUnique: jest.fn(),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      session: {
        create: jest.fn(),
        findUnique: jest.fn(),
        updateMany: jest.fn(),
      },
      auditLog: {
        findFirst: jest.fn(),
        create: jest.fn(),
      },
      $transaction: jest.fn((callback) => callback(mockPrisma)),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: AuthMailService, useValue: { send } },
        {
          provide: PrismaService,
          useValue: mockPrisma,
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('only resends to pending signups and returns a neutral result', async () => {
    const email = 'member@example.test';
    const neutral = await service.resendVerification(email);
    mockPrisma.user.findUnique.mockResolvedValue({ id: 'u', status: UserStatus.PENDING });
    expect(await service.resendVerification(email)).toEqual(neutral);
    expect(send).not.toHaveBeenCalled();
    mockPrisma.auditLog.findFirst.mockResolvedValue({ id: 'signup' });
    expect(await service.resendVerification(email)).toEqual(neutral);
    expect(send).toHaveBeenCalledWith(email, 'verify-email', expect.any(String));
    mockPrisma.user.findUnique.mockResolvedValue({ id: 'u', status: UserStatus.ACTIVE });
    expect(await service.resendVerification(email)).toEqual(neutral);
    expect(send).toHaveBeenCalledTimes(1);
  });

  it('keeps reset responses identical and only mails active accounts', async () => {
    const email = 'member@example.test';
    const neutral = await service.forgotPassword(email);
    expect(neutral).not.toHaveProperty('resetToken');
    mockPrisma.user.findUnique.mockResolvedValue({ id: 'u', status: UserStatus.PENDING });
    expect(await service.forgotPassword(email)).toEqual(neutral);
    expect(send).not.toHaveBeenCalled();
    mockPrisma.user.findUnique.mockResolvedValue({ id: 'u', status: UserStatus.ACTIVE });
    expect(await service.forgotPassword(email)).toEqual(neutral);
    expect(send).toHaveBeenCalledWith(email, 'reset-password', expect.any(String));
    expect(mockPrisma.passwordResetToken.create.mock.calls[0][0].data.tokenHash)
      .toBe(hashToken(send.mock.calls[0][2]));
  });

  it('rejects expired or used links and lost update races', async () => {
    const record = { id: 't', userId: 'u', expiresAt: new Date(Date.now() + 60000) };
    for (const invalid of [{ ...record, usedAt: new Date() }, { ...record, expiresAt: new Date(0) }]) {
      mockPrisma.verificationToken.findUnique.mockResolvedValue(invalid);
      mockPrisma.passwordResetToken.findUnique.mockResolvedValue(invalid);
      await expect(service.verifyEmail('invalid')).rejects.toThrow(BadRequestException);
      await expect(service.resetPassword('invalid', 'unused')).rejects.toThrow(BadRequestException);
    }
    expect(mockPrisma.$transaction).not.toHaveBeenCalled();
    mockPrisma.verificationToken.findUnique.mockResolvedValue(record);
    mockPrisma.user.updateMany.mockResolvedValue({ count: 0 });
    await expect(service.verifyEmail('race')).rejects.toThrow(BadRequestException);
    mockPrisma.passwordResetToken.findUnique.mockResolvedValue(record);
    mockPrisma.passwordResetToken.updateMany.mockResolvedValue({ count: 0 });
    await expect(service.resetPassword('race', 'unused')).rejects.toThrow(BadRequestException);
    expect(mockPrisma.auditLog.create).not.toHaveBeenCalled();
  });

  describe('signup', () => {
    it('throws ConflictException if email is already taken', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({ id: 'u1', email: 'existing@gcet.ac.in' });

      await expect(
        service.signup({
          email: 'existing@gcet.ac.in',
          password: 'Password123!',
          full_name: 'Existing User',
        }),
      ).rejects.toThrow(ConflictException);
    });

    it('creates pending user, verification token, member role assignment, and audit log', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);
      mockPrisma.role.findUnique.mockResolvedValue({ id: 'role-member', code: RoleCode.MEMBER });
      mockPrisma.user.create.mockResolvedValue({
        id: 'u-new',
        email: 'new@gcet.ac.in',
        status: UserStatus.PENDING,
      });

      const res = await service.signup({
        email: 'new@gcet.ac.in',
        password: 'SecurePassword123!',
        full_name: 'New Student',
        enrollment_no: '210010116001',
      });

      expect(res.verificationRequired).toBe(true);
      expect(res).not.toHaveProperty('verificationToken');
      expect(send).toHaveBeenCalledWith('new@gcet.ac.in', 'verify-email', expect.any(String));
      expect(mockPrisma.verificationToken.create.mock.calls[0][0].data.tokenHash)
        .toBe(hashToken(send.mock.calls[0][2]));
      expect(mockPrisma.user.create).toHaveBeenCalled();
      expect(mockPrisma.verificationToken.create).toHaveBeenCalled();
      expect(mockPrisma.auditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ action: 'AUTH_SIGNUP' }),
        }),
      );
    });
  });

  describe('verifyEmail', () => {
    it('throws BadRequestException on invalid or expired token', async () => {
      mockPrisma.verificationToken.findUnique.mockResolvedValue(null);

      await expect(service.verifyEmail('invalid-token')).rejects.toThrow(BadRequestException);
    });

    it('activates user, consumes token, and writes audit log on valid token', async () => {
      mockPrisma.verificationToken.findUnique.mockResolvedValue({
        id: 'vt-1',
        userId: 'u1',
        usedAt: null,
        expiresAt: new Date(Date.now() + 100000),
      });

      const res = await service.verifyEmail('valid-token');
      expect(res.message).toContain('successfully verified');
      expect(mockPrisma.verificationToken.updateMany).toHaveBeenCalled();
      expect(mockPrisma.user.updateMany).toHaveBeenCalledWith({
        where: { id: 'u1', status: UserStatus.PENDING },
        data: { status: UserStatus.ACTIVE },
      });
      expect(mockPrisma.auditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ action: 'AUTH_EMAIL_VERIFIED' }),
        }),
      );
    });
  });

  describe('login', () => {
    it('throws UnauthorizedException and audits when user is not found', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);

      await expect(
        service.login({ email: 'unknown@gcet.ac.in', password: 'Password123!' }),
      ).rejects.toThrow(UnauthorizedException);

      expect(mockPrisma.auditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ action: 'AUTH_LOGIN_FAILURE' }),
        }),
      );
    });

    it('throws UnauthorizedException and audits when password is wrong', async () => {
      const realHash = await hashPassword('CorrectPassword123!');
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 'u1',
        email: 'user@gcet.ac.in',
        passwordHash: realHash,
        status: UserStatus.ACTIVE,
        roleAssignments: [],
      });

      await expect(
        service.login({ email: 'user@gcet.ac.in', password: 'WrongPassword123!' }),
      ).rejects.toThrow(UnauthorizedException);

      expect(mockPrisma.auditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ action: 'AUTH_LOGIN_FAILURE' }),
        }),
      );
    });

    it('throws UnauthorizedException if account is pending verification', async () => {
      const realHash = await hashPassword('CorrectPassword123!');
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 'u1',
        email: 'user@gcet.ac.in',
        passwordHash: realHash,
        status: UserStatus.PENDING,
        roleAssignments: [],
      });

      await expect(
        service.login({ email: 'user@gcet.ac.in', password: 'CorrectPassword123!' }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('creates active session, audits, and returns user with roles on successful credentials', async () => {
      const realHash = await hashPassword('CorrectPassword123!');
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 'u1',
        email: 'user@gcet.ac.in',
        name: 'Jane Doe',
        passwordHash: realHash,
        status: UserStatus.ACTIVE,
        enrollmentNo: '210010116001',
        photo: null,
        roleAssignments: [
          {
            role: { code: RoleCode.MEMBER },
            termEnd: null,
          },
        ],
      });
      mockPrisma.session.create.mockResolvedValue({ id: 'sess-1' });

      const res = await service.login(
        { email: 'user@gcet.ac.in', password: 'CorrectPassword123!' },
        '127.0.0.1',
        'Mozilla/5.0',
      );

      expect(res.sessionToken).toBeDefined();
      expect(res.user.email).toBe('user@gcet.ac.in');
      expect(res.user.roles).toContain(RoleCode.MEMBER);
      expect(mockPrisma.session.create).toHaveBeenCalled();
      expect(mockPrisma.auditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ action: 'AUTH_LOGIN_SUCCESS' }),
        }),
      );
    });
  });

  describe('resetPassword', () => {
    it('updates password, consumes token, revokes all active sessions, and audits', async () => {
      const token = generateSecureToken();
      const tokenHash = hashToken(token);

      mockPrisma.passwordResetToken.findUnique.mockResolvedValue({
        id: 'prt-1',
        userId: 'u1',
        tokenHash,
        usedAt: null,
        expiresAt: new Date(Date.now() + 100000),
      });

      const res = await service.resetPassword(token, 'NewSecurePassword123!');

      expect(res.message).toContain('Password successfully reset');
      expect(mockPrisma.passwordResetToken.updateMany).toHaveBeenCalled();
      expect(mockPrisma.user.update).toHaveBeenCalled();
      expect(mockPrisma.session.updateMany).toHaveBeenCalledWith({
        where: { userId: 'u1', revokedAt: null },
        data: expect.objectContaining({ revokedAt: expect.any(Date) }),
      });
      expect(mockPrisma.auditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ action: 'AUTH_PASSWORD_RESET_SUCCESS' }),
        }),
      );
    });
  });
});
