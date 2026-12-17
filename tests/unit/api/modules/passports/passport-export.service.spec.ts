import { Test, TestingModule } from '@nestjs/testing';
import { PassportExportService } from '../../../../../apps/api/src/modules/passports/services/passport-export.service.js';
import { PassportAggregationService } from '../../../../../apps/api/src/modules/passports/services/passport-aggregation.service.js';
import { PassportPdfService } from '../../../../../apps/api/src/modules/passports/services/passport-pdf.service.js';
import { PassportStorageService } from '../../../../../apps/api/src/modules/passports/services/passport-storage.service.js';
import { VerificationCodeService } from '../../../../../apps/api/src/modules/certificates/verification/verification-code.service.js';
import { PrismaService } from '../../../../../apps/api/src/infra/prisma/prisma.service.js';
import { CurrentUser, PermissionCode, ErrorCode } from '@csi/shared';
import { ForbiddenException, NotFoundException, ConflictException } from '@nestjs/common';

describe('PassportExportService', () => {
  let service: PassportExportService;

  const mockPrisma = {
    passport: {
      create: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
      findUnique: jest.fn(),
      findFirst: jest.fn(),
    },
    $transaction: jest.fn(),
  };

  const mockAggregationService = {
    getStudentPassport: jest.fn(),
  };

  const mockPdfService = {
    generatePassportPdf: jest.fn(),
  };

  const mockStorageService = {
    savePassportPdf: jest.fn(),
    hasPassportPdf: jest.fn(),
    getPassportPdf: jest.fn(),
    verifyFileIntegrity: jest.fn(),
    deletePassportPdf: jest.fn(),
  };

  const mockVerificationCodeService = {
    generateVerificationCode: jest.fn(),
    formatVerificationCode: jest.fn(),
    hashVerificationCode: jest.fn(),
  };

  const mockStudentUser: CurrentUser = {
    id: 'student-id-1',
    full_name: 'Ananya Sharma',
    email: 'ananya@gcet.ac.in',
    status: 'active',
    roles: ['member'],
    permissions: [PermissionCode.SELF_DASHBOARD],
  };

  const mockAdminUser: CurrentUser = {
    id: 'admin-id-1',
    full_name: 'Admin User',
    email: 'admin@gcet.ac.in',
    status: 'active',
    roles: ['admin'],
    permissions: [PermissionCode.EXPORT_DATA],
  };

  const mockIntruderUser: CurrentUser = {
    id: 'intruder-id-1',
    full_name: 'Intruder User',
    email: 'intruder@gcet.ac.in',
    status: 'active',
    roles: ['member'],
    permissions: [PermissionCode.SELF_DASHBOARD],
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    mockAggregationService.getStudentPassport.mockResolvedValue({
      student: { id: 'student-id-1', name: 'Ananya Sharma' },
      summary: { eventsAttended: 1, certificatesEarned: 1, committeeTenures: 0, totalActivities: 2 },
      activities: [],
    });

    mockPdfService.generatePassportPdf.mockResolvedValue({
      pdfBuffer: Buffer.from('%PDF-dummy-bytes'),
      fileHash: 'sha256hash123',
    });

    mockStorageService.savePassportPdf.mockResolvedValue({
      storagePath: 'student-id-1.pdf',
      fileHash: 'sha256hash123',
      fileSizeBytes: 100,
    });
    mockStorageService.deletePassportPdf.mockResolvedValue(true);
    mockStorageService.hasPassportPdf.mockReturnValue(true);
    mockStorageService.getPassportPdf.mockResolvedValue(Buffer.from('%PDF-dummy-bytes'));
    mockStorageService.verifyFileIntegrity.mockResolvedValue(true);

    mockPrisma.$transaction.mockImplementation((fn: (tx: unknown) => unknown) => fn(mockPrisma));

    mockVerificationCodeService.generateVerificationCode.mockReturnValue('47XQ9M2KW8TR5VNP');
    mockVerificationCodeService.formatVerificationCode.mockReturnValue('47XQ-9M2K-W8TR-5VNP');
    mockVerificationCodeService.hashVerificationCode.mockReturnValue('codehash123');

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PassportExportService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: PassportAggregationService, useValue: mockAggregationService },
        { provide: PassportPdfService, useValue: mockPdfService },
        { provide: PassportStorageService, useValue: mockStorageService },
        { provide: VerificationCodeService, useValue: mockVerificationCodeService },
      ],
    }).compile();

    service = module.get<PassportExportService>(PassportExportService);
  });

  describe('exportPassport', () => {
    it('allows student to export their own activity passport', async () => {
      mockPrisma.passport.create.mockResolvedValue({ id: 'p-new-1', passportNumber: 'CSI-PASS-2026-0001' });
      mockPrisma.passport.update.mockResolvedValue({});

      const res = await service.exportPassport('student-id-1', mockStudentUser);

      expect(res.pdfBuffer).toBeDefined();
      expect(res.filename).toContain('Ananya_Sharma');
      expect(mockPrisma.passport.create).toHaveBeenCalled();
    });

    it('allows administrator with EXPORT_DATA to export student passport', async () => {
      mockPrisma.passport.create.mockResolvedValue({ id: 'p-new-1', passportNumber: 'CSI-PASS-2026-0001' });
      mockPrisma.passport.update.mockResolvedValue({});

      const res = await service.exportPassport('student-id-1', mockAdminUser);

      expect(res.pdfBuffer).toBeDefined();
      expect(mockPrisma.passport.create).toHaveBeenCalled();
    });

    it('cleans up persisted storage file and rethrows when database transaction fails (HR-010 / F39)', async () => {
      mockStorageService.savePassportPdf.mockResolvedValue({
        storagePath: 'failing-passport.pdf',
        fileHash: 'sha256hash123',
        fileSizeBytes: 100,
      });
      mockPrisma.$transaction.mockRejectedValue(new Error('DB transaction deadlocked'));

      await expect(
        service.exportPassport('student-id-1', mockStudentUser),
      ).rejects.toThrow('DB transaction deadlocked');

      expect(mockStorageService.deletePassportPdf).toHaveBeenCalledWith('failing-passport.pdf');
    });

    it('denies intruder student from exporting another student passport (IDOR)', async () => {
      await expect(
        service.exportPassport('student-id-1', mockIntruderUser),
      ).rejects.toThrow(ForbiddenException);
    });

    it('generates high-entropy 16-hex-char passport numbers (TASK-032 / F25)', async () => {
      mockPrisma.passport.create.mockResolvedValue({ id: 'p-entropy-1' });
      mockPrisma.passport.updateMany.mockResolvedValue({ count: 0 });

      const res = await service.exportPassport('student-id-1', mockStudentUser);

      expect(res.passportNumber).toMatch(/^CSI-PASS-\d{4}-[0-9A-F]{16}$/);
    });

    it('does not supersede existing active passports if PDF rendering or storage fails (TASK-032 / F25)', async () => {
      mockPdfService.generatePassportPdf.mockRejectedValueOnce(new Error('PDF engine error'));

      await expect(
        service.exportPassport('student-id-1', mockStudentUser),
      ).rejects.toThrow('PDF engine error');

      expect(mockPrisma.passport.updateMany).not.toHaveBeenCalled();
      expect(mockPrisma.$transaction).not.toHaveBeenCalled();

      mockPdfService.generatePassportPdf.mockResolvedValueOnce({
        pdfBuffer: Buffer.from('%PDF-dummy-bytes'),
        fileHash: 'sha256hash123',
      });
      mockStorageService.savePassportPdf.mockRejectedValueOnce(new Error('Disk full'));

      await expect(
        service.exportPassport('student-id-1', mockStudentUser),
      ).rejects.toThrow('Disk full');

      expect(mockPrisma.passport.updateMany).not.toHaveBeenCalled();
      expect(mockPrisma.$transaction).not.toHaveBeenCalled();
    });

    it('retries on P2002 unique constraint collision and cleans up orphaned PDF from failed attempt (TASK-032 / F25)', async () => {
      mockStorageService.savePassportPdf
        .mockResolvedValueOnce({
          storagePath: 'attempt-1.pdf',
          fileHash: 'hash1',
          fileSizeBytes: 100,
        })
        .mockResolvedValueOnce({
          storagePath: 'attempt-2.pdf',
          fileHash: 'hash2',
          fileSizeBytes: 100,
        });

      const p2002Error = Object.assign(new Error('Unique constraint failed'), { code: 'P2002' });
      mockPrisma.$transaction
        .mockRejectedValueOnce(p2002Error)
        .mockImplementationOnce((fn: (tx: unknown) => unknown) => fn(mockPrisma));

      mockPrisma.passport.updateMany.mockResolvedValue({ count: 1 });
      mockPrisma.passport.create.mockResolvedValue({ id: 'p-retry-2' });

      const res = await service.exportPassport('student-id-1', mockStudentUser);

      expect(res.passportId).toBe('p-retry-2');
      expect(mockStorageService.deletePassportPdf).toHaveBeenCalledTimes(1);
      expect(mockStorageService.deletePassportPdf).toHaveBeenCalledWith('attempt-1.pdf');
      expect(mockPrisma.$transaction).toHaveBeenCalledTimes(2);
    });
  });

  describe('getPassportDownload', () => {
    it('throws NotFoundException when passport does not exist', async () => {
      mockPrisma.passport.findUnique.mockResolvedValue(null);

      await expect(
        service.getPassportDownload('missing-id', mockStudentUser),
      ).rejects.toThrow(NotFoundException);
    });

    it('denies intruder user from downloading another student passport', async () => {
      mockPrisma.passport.findUnique.mockResolvedValue({
        id: 'p-1',
        userId: 'student-id-1',
        user: { id: 'student-id-1', name: 'Ananya Sharma' },
        storagePath: 'p-1.pdf',
        fileHash: 'sha256hash123',
      });

      await expect(
        service.getPassportDownload('p-1', mockIntruderUser),
      ).rejects.toThrow(ForbiddenException);
    });

    it('throws ConflictException (PASSPORT_FILE_UNAVAILABLE) when file is missing from storage', async () => {
      mockPrisma.passport.findUnique.mockResolvedValue({
        id: 'p-1',
        userId: 'student-id-1',
        user: { id: 'student-id-1', name: 'Ananya Sharma' },
        storagePath: 'missing.pdf',
        fileHash: 'sha256hash123',
      });
      mockStorageService.hasPassportPdf.mockReturnValue(false);

      try {
        await service.getPassportDownload('p-1', mockStudentUser);
        fail('Expected ConflictException');
      } catch (err: unknown) {
        expect(err).toBeInstanceOf(ConflictException);
        const res = (err as ConflictException).getResponse() as { code: string };
        expect(res.code).toBe(ErrorCode.PASSPORT_FILE_UNAVAILABLE);
      }
    });

    it('throws ConflictException (PASSPORT_INTEGRITY_MISMATCH) when file integrity fails', async () => {
      mockPrisma.passport.findUnique.mockResolvedValue({
        id: 'p-1',
        userId: 'student-id-1',
        user: { id: 'student-id-1', name: 'Ananya Sharma' },
        storagePath: 'p-1.pdf',
        fileHash: 'expected-hash',
      });
      mockStorageService.hasPassportPdf.mockReturnValue(true);
      mockStorageService.verifyFileIntegrity.mockResolvedValue(false); // Tampered file

      try {
        await service.getPassportDownload('p-1', mockStudentUser);
        fail('Expected ConflictException');
      } catch (err: unknown) {
        expect(err).toBeInstanceOf(ConflictException);
        const res = (err as ConflictException).getResponse() as { code: string };
        expect(res.code).toBe(ErrorCode.PASSPORT_INTEGRITY_MISMATCH);
      }
    });

    it('returns PDF buffer and filename when file is intact and authorized', async () => {
      mockPrisma.passport.findUnique.mockResolvedValue({
        id: 'p-1',
        userId: 'student-id-1',
        user: { id: 'student-id-1', name: 'Ananya Sharma' },
        storagePath: 'p-1.pdf',
        fileHash: 'expected-hash',
      });
      mockStorageService.hasPassportPdf.mockReturnValue(true);
      mockStorageService.verifyFileIntegrity.mockResolvedValue(true);

      const res = await service.getPassportDownload('p-1', mockStudentUser);

      expect(res.pdfBuffer).toBeDefined();
      expect(res.filename).toBe('passport-Ananya_Sharma.pdf');
    });
  });

  describe('getLatestPassportDownload (TASK-035 / F42)', () => {
    it('throws NotFoundException and remains strictly read-only when no active passport exists', async () => {
      mockPrisma.passport.findFirst.mockResolvedValue(null);

      await expect(
        service.getLatestPassportDownload('student-id-1', mockStudentUser),
      ).rejects.toThrow(NotFoundException);

      expect(mockPdfService.generatePassportPdf).not.toHaveBeenCalled();
      expect(mockStorageService.savePassportPdf).not.toHaveBeenCalled();
      expect(mockPrisma.passport.create).not.toHaveBeenCalled();
    });

    it('downloads existing active passport without triggering regeneration', async () => {
      mockPrisma.passport.findFirst.mockResolvedValue({
        id: 'p-active-1',
        userId: 'student-id-1',
        status: 'active',
      });
      mockPrisma.passport.findUnique.mockResolvedValue({
        id: 'p-active-1',
        userId: 'student-id-1',
        user: { id: 'student-id-1', name: 'Ananya Sharma' },
        storagePath: 'p-active-1.pdf',
        fileHash: 'expected-hash',
      });
      mockStorageService.hasPassportPdf.mockReturnValue(true);
      mockStorageService.verifyFileIntegrity.mockResolvedValue(true);

      const res = await service.getLatestPassportDownload('student-id-1', mockStudentUser);

      expect(res.pdfBuffer).toBeDefined();
      expect(res.filename).toBe('passport-Ananya_Sharma.pdf');
      expect(mockPdfService.generatePassportPdf).not.toHaveBeenCalled();
      expect(mockPrisma.passport.create).not.toHaveBeenCalled();
    });
  });
});
