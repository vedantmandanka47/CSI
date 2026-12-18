import {
  Injectable,
  Logger,
  NotFoundException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common';
import { randomBytes, randomUUID } from 'crypto';
import { PrismaService } from '../../../infra/prisma/prisma.service.js';
import { PassportAggregationService } from './passport-aggregation.service.js';
import { PassportPdfService } from './passport-pdf.service.js';
import { PassportStorageService } from './passport-storage.service.js';
import { VerificationCodeService } from '../../certificates/verification/verification-code.service.js';
import { CurrentUser, PermissionCode, ErrorCode } from '@csi/shared';
import { env } from '../../../config/env.js';

@Injectable()
export class PassportExportService {
  private readonly logger = new Logger(PassportExportService.name);

  private static readonly MAX_COLLISION_RETRIES = 3;

  constructor(
    private readonly prisma: PrismaService,
    private readonly aggregationService: PassportAggregationService,
    private readonly pdfService: PassportPdfService,
    private readonly storageService: PassportStorageService,
    private readonly verificationCodeService: VerificationCodeService,
  ) {}

  private generatePassportNumber(year: number): string {
    // 8 random bytes = 16 hex chars (64-bit entropy) to eliminate birthday-paradox collisions
    const entropyHex = randomBytes(8).toString('hex').toUpperCase();
    return `CSI-PASS-${year}-${entropyHex}`;
  }

  private isUniqueConstraintViolation(err: unknown): boolean {
    if (typeof err === 'object' && err !== null && 'code' in err) {
      return (err as { code?: unknown }).code === 'P2002';
    }
    return false;
  }

  /**
   * Generates a new verified, tamper-evident passport PDF dossier.
   * Stages PDF rendering and storage before transactionally superseding prior active passports,
   * and retries on rare unique identifier collisions.
   */
  async exportPassport(
    userId: string,
    currentUser: CurrentUser,
  ): Promise<{ passportId: string; passportNumber: string; pdfBuffer: Buffer; filename: string }> {
    // Authorization check
    const isOwner = currentUser.id === userId;
    const hasAdminPerm =
      currentUser.permissions.includes(PermissionCode.EXPORT_DATA) ||
      currentUser.permissions.includes(PermissionCode.ROSTER_MANAGE);

    if (!isOwner && !hasAdminPerm) {
      throw new ForbiddenException({
        code: ErrorCode.FORBIDDEN,
        message: 'You are not authorized to export this activity passport.',
      });
    }

    // 1. Aggregate authoritative verified student achievements
    const passportData = await this.aggregationService.getStudentPassport(userId);
    const year = new Date().getFullYear();
    const baseUrl = env.PUBLIC_APP_URL || 'http://localhost:3000';

    for (let attempt = 1; attempt <= PassportExportService.MAX_COLLISION_RETRIES; attempt++) {
      // 2. Generate high-entropy unique identifiers and cryptographic verification references
      const passportNumber = this.generatePassportNumber(year);
      const rawVerificationCode = this.verificationCodeService.generateVerificationCode();
      const formattedVerificationCode =
        this.verificationCodeService.formatVerificationCode(rawVerificationCode);
      const verificationCodeHash =
        this.verificationCodeService.hashVerificationCode(rawVerificationCode);
      const verificationUrl = `${baseUrl}/verify/${rawVerificationCode}`;

      // 3. Stage PDF rendering before touching any existing active passport records
      const rendered = await this.pdfService.generatePassportPdf(
        passportData,
        passportNumber,
        formattedVerificationCode,
        verificationUrl,
      );

      // 4. Pre-generate UUID and persist PDF to safe storage with compensating rollback on DB failure (HR-010 / F39)
      const passportId = randomUUID();
      let savedStoragePath: string | null = null;

      try {
        const savedFile = await this.storageService.savePassportPdf(
          passportId,
          rendered.pdfBuffer,
        );
        savedStoragePath = savedFile.storagePath;

        // 5. Transactionally supersede prior active passports and persist new passport snapshot
        const passportRecord = await this.prisma.$transaction(async (tx) => {
          // Mark earlier active passports for this student as 'superseded' to preserve historical snapshot
          await tx.passport.updateMany({
            where: {
              userId: passportData.student.id,
              status: 'active',
            },
            data: {
              status: 'superseded',
            },
          });

          // Create Passport Record in Database with full activity snapshot and verified storage path
          return tx.passport.create({
            data: {
              id: passportId,
              userId: passportData.student.id,
              passportNumber,
              status: 'active',
              storagePath: savedFile.storagePath,
              fileHash: rendered.fileHash,
              fileSizeBytes: rendered.pdfBuffer.length,
              verificationCodeHash,
              summaryJson: {
                counts: passportData.summary,
                activities: passportData.activities.map((a) => ({
                  id: a.id,
                  type: a.type,
                  title: a.title,
                  category: a.category,
                  date: a.date,
                  verificationStatus: a.verificationStatus,
                })),
                snapshotAt: new Date().toISOString(),
                version: 1,
              },
              generatedAt: new Date(),
            },
          });
        });

        this.logger.log(
          `Generated Activity Passport '${passportRecord.id}' (${passportNumber}) for student '${passportData.student.name}'`,
        );

        const safeName = passportData.student.name.replace(/[^a-zA-Z0-9_-]/g, '_');
        return {
          passportId: passportRecord.id,
          passportNumber,
          pdfBuffer: rendered.pdfBuffer,
          filename: `passport-${safeName}.pdf`,
        };
      } catch (err) {
        // Reconcile storage write with database failure: delete newly created file if DB transaction fails (HR-010 / F39)
        if (savedStoragePath) {
          try {
            await this.storageService.deletePassportPdf(savedStoragePath);
          } catch (cleanupErr) {
            this.logger.warn(`Failed to clean up orphaned passport PDF at '${savedStoragePath}': ${cleanupErr}`);
          }
        }

        if (
          this.isUniqueConstraintViolation(err) &&
          attempt < PassportExportService.MAX_COLLISION_RETRIES
        ) {
          this.logger.warn(
            `Passport unique identifier collision on attempt ${attempt}/${PassportExportService.MAX_COLLISION_RETRIES}. Retrying...`,
          );
          continue;
        }

        throw err;
      }
    }

    throw new ConflictException({
      code: ErrorCode.CONFLICT,
      message: 'Failed to generate a unique activity passport after maximum retries.',
    });
  }

  /**
   * Retrieves an issued passport PDF with mandatory tamper-detection check.
   */
  async getPassportDownload(
    passportId: string,
    currentUser: CurrentUser,
  ): Promise<{ pdfBuffer: Buffer; filename: string }> {
    const passport = await this.prisma.passport.findUnique({
      where: { id: passportId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    if (!passport) {
      throw new NotFoundException({
        code: ErrorCode.PASSPORT_NOT_FOUND,
        message: `Passport with ID '${passportId}' was not found.`,
      });
    }

    // Authorization check
    const isOwner = currentUser.id === passport.userId;
    const hasAdminPerm =
      currentUser.permissions.includes(PermissionCode.EXPORT_DATA) ||
      currentUser.permissions.includes(PermissionCode.ROSTER_MANAGE);

    if (!isOwner && !hasAdminPerm) {
      throw new ForbiddenException({
        code: ErrorCode.FORBIDDEN,
        message: 'You are not authorized to download this activity passport.',
      });
    }

    // 1. Missing File Detection
    if (!passport.storagePath || !this.storageService.hasPassportPdf(passport.storagePath)) {
      this.logger.error(
        `Passport PDF file is missing from storage for passport '${passport.id}'.`,
      );
      throw new ConflictException({
        code: ErrorCode.PASSPORT_FILE_UNAVAILABLE,
        message:
          'The activity passport file is currently unavailable in storage. Please regenerate your dossier.',
      });
    }

    // 2. Document Integrity Check (SHA-256)
    if (passport.fileHash) {
      const integrityOk = await this.storageService.verifyFileIntegrity(
        passport.storagePath,
        passport.fileHash,
      );

      if (!integrityOk) {
        this.logger.warn(
          `Integrity verification failed on download for passport '${passport.id}'.`,
        );
        throw new ConflictException({
          code: ErrorCode.PASSPORT_INTEGRITY_MISMATCH,
          message:
            'Passport document integrity check failed. The stored file has been modified or corrupted.',
        });
      }
    }

    // 3. Retrieve Buffer
    const pdfBuffer = await this.storageService.getPassportPdf(passport.storagePath);
    const safeName = passport.user.name.replace(/[^a-zA-Z0-9_-]/g, '_');

    return {
      pdfBuffer,
      filename: `passport-${safeName}.pdf`,
    };
  }

  /**
   * Downloads the latest generated passport PDF for a user (strictly read-only).
   * Never triggers PDF generation on GET; callers must use POST export first.
   */
  async getLatestPassportDownload(
    userId: string,
    currentUser: CurrentUser,
  ): Promise<{ pdfBuffer: Buffer; filename: string }> {
    const isOwner = currentUser.id === userId;
    const hasAdminPerm =
      currentUser.permissions.includes(PermissionCode.EXPORT_DATA) ||
      currentUser.permissions.includes(PermissionCode.ROSTER_MANAGE);

    if (!isOwner && !hasAdminPerm) {
      throw new ForbiddenException({
        code: ErrorCode.FORBIDDEN,
        message: 'You are not authorized to download this activity passport.',
      });
    }

    const latestPassport = await this.prisma.passport.findFirst({
      where: {
        userId,
        status: 'active',
      },
      orderBy: {
        generatedAt: 'desc',
      },
    });

    if (!latestPassport) {
      throw new NotFoundException({
        code: ErrorCode.PASSPORT_NOT_FOUND,
        message:
          'No active activity passport found. Please generate your dossier first via POST /api/me/passport/export.',
      });
    }

    return this.getPassportDownload(latestPassport.id, currentUser);
  }
}
