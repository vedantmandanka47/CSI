import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  ConflictException,
  Logger,
} from '@nestjs/common';
import { Prisma, Certificate as PrismaCertificate } from '@prisma/client';
import { PrismaService } from '../../../infra/prisma/prisma.service.js';
import { ParticipantResolverService } from './participant-resolver.service.js';
import { CertificateNumberGeneratorService } from './certificate-number-generator.service.js';
import { CertificateTemplateEngineService } from '../templates/certificate-template-engine.service.js';
import { CertificateBatchProcessorService } from '../batches/certificate-batch-processor.service.js';
import { CertificateStorageService } from '../storage/certificate-storage.service.js';
import {
  CreateCertificateBatchInput,
  CertificateBatchResponse,
  CertificateQuery,
  CertificateDetail,
  BatchStatus,
  CertificateStatus,
  CertificateType,
  CurrentUser,
  PermissionCode,
  ErrorCode,
} from '@csi/shared';
import { createHash } from 'crypto';

@Injectable()
export class CertificateIssuanceService {
  private readonly logger = new Logger(CertificateIssuanceService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly participantResolver: ParticipantResolverService,
    private readonly numberGenerator: CertificateNumberGeneratorService,
    private readonly templateEngine: CertificateTemplateEngineService,
    private readonly batchProcessor: CertificateBatchProcessorService,
    private readonly storageService: CertificateStorageService,
  ) {}

  /**
   * Creates an idempotent certificate batch and dispatches async background processing.
   */
  async createBatch(
    input: CreateCertificateBatchInput,
    actorId: string,
    clientIp?: string,
  ): Promise<CertificateBatchResponse> {
    // 1. Idempotency Check (Idempotency-Key header) (AUD-CERT-02)
    if (input.idempotencyKey) {
      const existingKey = await this.prisma.idempotencyKey.findUnique({
        where: { key: input.idempotencyKey },
      });

      if (existingKey) {
        // Expiration check: if the key has expired, purge and re-issue
        if (existingKey.expiresAt && existingKey.expiresAt <= new Date()) {
          this.logger.log(`Idempotency key '${input.idempotencyKey}' has expired. Purging stale key.`);
          await this.prisma.idempotencyKey.delete({ where: { key: input.idempotencyKey } }).catch(() => {});
        } else {
          // Payload hash match check: ensure replay payload is identical
          const currentRequestHash = createHash('sha256')
            .update(JSON.stringify(input))
            .digest('hex');

          if (existingKey.requestHash && existingKey.requestHash !== currentRequestHash) {
            throw new BadRequestException({
              code: 'IDEMPOTENCY_PAYLOAD_MISMATCH',
              message: 'Provided Idempotency-Key was already used with a different request payload.',
            });
          }

          if (existingKey.response) {
            this.logger.log(`Returning cached response for idempotency key '${input.idempotencyKey}'`);
            return existingKey.response as unknown as CertificateBatchResponse;
          }
        }
      }
    }

    // 2. Event Existence & Details
    const event = await this.prisma.event.findUnique({
      where: { id: input.eventId },
    });

    if (!event) {
      throw new NotFoundException(`Event with ID '${input.eventId}' was not found.`);
    }

    if(event.planId)throw new BadRequestException('Use the reviewed PDF workflow for planned events.');
    // 3. Resolve Template Configuration
    let templateConfig = input.templateConfig;
    if (templateConfig) {
      templateConfig = this.templateEngine.validateTemplate(templateConfig);
    } else if (input.templateId === 'csi-default-merit' || input.certificateType === CertificateType.MERIT) {
      templateConfig = CertificateTemplateEngineService.DEFAULT_CSI_MERIT_TEMPLATE;
    } else {
      templateConfig = CertificateTemplateEngineService.DEFAULT_CSI_PARTICIPATION_TEMPLATE;
    }

    // 4. Resolve Eligible Participants
    const participants = await this.participantResolver.resolveEligibleParticipants(
      input.eventId,
      input.eligibilityMode,
      input.recipients,
    );

    if (participants.length === 0) {
      throw new BadRequestException(
        `No eligible participants found for event '${event.title}' under criteria '${input.eligibilityMode}'.`,
      );
    }

    // 5. Check for already issued certificates (Duplicate Prevention)
    const existingCerts = await this.prisma.certificate.findMany({
      where: {
        eventId: input.eventId,
        certificateType: input.certificateType,
        recipientEmail: { in: participants.map((p) => p.recipientEmail) },
      },
      select: { recipientEmail: true, status: true },
    });

    const existingEmails = new Set(
      existingCerts.map((c) => c.recipientEmail.toLowerCase().trim()),
    );

    // Filter out participants who already have a completed or pending certificate for this event & type
    const eligibleToCreate = participants.filter(
      (p) => !existingEmails.has(p.recipientEmail.toLowerCase().trim()),
    );

    if (eligibleToCreate.length === 0) {
      throw new BadRequestException(
        `All ${participants.length} eligible participants already have a certificate of type '${input.certificateType}' for this event.`,
      );
    }

    const issueDate =
      input.issueDate ||
      new Date().toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });

    // 6. Transactional Batch, Certificate Records, Audit Log & Idempotency Key Creation (TASK-030 / F23)
    const { batch, response } = await this.prisma.$transaction(async (tx) => {
      let currentBatch = await tx.certificateBatch.create({
        data: {
          eventId: input.eventId,
          templateId: input.templateId,
          templateConfig: templateConfig as unknown as Prisma.InputJsonValue,
          certificateType: input.certificateType,
          status: BatchStatus.PENDING,
          totalCount: eligibleToCreate.length,
          successCount: 0,
          failedCount: 0,
          createdById: actorId,
        },
      });

      const certRecords = eligibleToCreate.map((p) => {
        const certNumber = this.numberGenerator.generateCertificateNumber(
          event.slug,
          p.recipientEmail,
          input.certificateType,
        );

        const isMember = p.recipientType === 'member';

        return {
          batchId: currentBatch.id,
          eventId: input.eventId,
          recipientType: p.recipientType,
          recipientId: isMember ? (p.recipientId ?? null) : null,
          guestRecipientId: !isMember ? (p.guestRecipientId ?? null) : null,
          recipientEmail: p.recipientEmail,
          recipientName: p.recipientName,
          certificateType: input.certificateType,
          certificateNumber: certNumber,
          issueDate,
          achievement: p.achievement,
          metadata: {
            collegeName: p.collegeName,
            ...(p.customPlaceholders || {}),
          } as unknown as Prisma.InputJsonValue,
          status: CertificateStatus.PENDING,
        };
      });

      // Insert certificate records in bulk and capture actual inserted count
      const insertResult = await tx.certificate.createMany({
        data: certRecords,
        skipDuplicates: true,
      });
      const createdCount = insertResult?.count ?? 0;

      if (createdCount === 0) {
        throw new BadRequestException(
          `All ${participants.length} eligible participants already have a certificate of type '${input.certificateType}' for this event.`,
        );
      }

      // Reconcile persisted batch totalCount if any concurrent duplicates were skipped
      if (createdCount !== eligibleToCreate.length) {
        currentBatch = await tx.certificateBatch.update({
          where: { id: currentBatch.id },
          data: { totalCount: createdCount },
        });
      }

      // Create Audit Log with actual inserted count
      await tx.auditLog.create({
        data: {
          actorId,
          action: 'CERTIFICATE_BATCH_CREATED',
          targetType: 'certificate_batch',
          targetId: currentBatch.id,
          ip: clientIp,
          afterJson: {
            batch_id: currentBatch.id,
            event_id: input.eventId,
            event_title: event.title,
            certificate_type: input.certificateType,
            recipient_count: createdCount,
            eligibility_mode: input.eligibilityMode,
          },
        },
      });

      const batchResponse: CertificateBatchResponse = {
        id: currentBatch.id,
        eventId: currentBatch.eventId,
        templateId: currentBatch.templateId,
        certificateType: currentBatch.certificateType,
        status: BatchStatus.PENDING,
        totalCount: createdCount,
        successCount: 0,
        failedCount: 0,
        progressPercent: 0,
        createdById: currentBatch.createdById,
        failureReason: null,
        createdAt: currentBatch.createdAt.toISOString(),
        updatedAt: currentBatch.updatedAt.toISOString(),
        completedAt: null,
      };

      // Store Idempotency Key response atomically inside the primary transaction
      if (input.idempotencyKey) {
        const requestHash = createHash('sha256')
          .update(JSON.stringify(input))
          .digest('hex');

        await tx.idempotencyKey.upsert({
          where: { key: input.idempotencyKey },
          update: {
            response: batchResponse as unknown as Prisma.InputJsonValue,
            statusCode: 201,
          },
          create: {
            key: input.idempotencyKey,
            userId: actorId,
            route: '/api/certificates/batches',
            requestHash,
            response: batchResponse as unknown as Prisma.InputJsonValue,
            statusCode: 201,
            expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours TTL
          },
        });
      }

      return { batch: currentBatch, response: batchResponse };
    });

    // 7. Dispatch Asynchronous Background Processing
    this.batchProcessor.dispatchBatch(batch.id);

    return response;
  }

  /**
   * Retrieves batch details and current progress.
   */
  async getBatchDetails(batchId: string): Promise<CertificateBatchResponse> {
    return this.batchProcessor.getBatchProgress(batchId);
  }

  /**
   * Lists certificate batches with pagination.
   */
  async listBatches(eventId?: string, page: number = 1, limit: number = 20) {
    const skip = (page - 1) * limit;
    const where = eventId ? { eventId } : {};

    const [batches, total] = await Promise.all([
      this.prisma.certificateBatch.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          event: { select: { id: true, title: true, slug: true } },
        },
      }),
      this.prisma.certificateBatch.count({ where }),
    ]);

    return {
      batches: batches.map((b) => ({
        id: b.id,
        eventId: b.eventId,
        eventTitle: b.event.title,
        templateId: b.templateId,
        certificateType: b.certificateType,
        status: b.status,
        totalCount: b.totalCount,
        successCount: b.successCount,
        failedCount: b.failedCount,
        progressPercent:
          b.totalCount > 0 ? Math.round(((b.successCount + b.failedCount) / b.totalCount) * 100) : 0,
        createdAt: b.createdAt.toISOString(),
        completedAt: b.completedAt ? b.completedAt.toISOString() : null,
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Lists certificates within a batch.
   */
  async listBatchCertificates(batchId: string, page: number = 1, limit: number = 50) {
    const skip = (page - 1) * limit;
    const where = { batchId };

    const [certificates, total] = await Promise.all([
      this.prisma.certificate.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'asc' },
      }),
      this.prisma.certificate.count({ where }),
    ]);

    return {
      certificates: certificates.map(this.mapCertificateDetail),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Queries certificates with filters and pagination.
   */
  async queryCertificates(query: CertificateQuery) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const where: Prisma.CertificateWhereInput = {};
    if (query.eventId) where.eventId = query.eventId;
    if (query.batchId) where.batchId = query.batchId;
    if (query.status) where.status = query.status;
    if (query.recipientEmail) where.recipientEmail = query.recipientEmail.toLowerCase().trim();
    if (query.search) {
      where.OR = [
        { recipientName: { contains: query.search, mode: 'insensitive' } },
        { certificateNumber: { contains: query.search, mode: 'insensitive' } },
        { recipientEmail: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [certificates, total] = await Promise.all([
      this.prisma.certificate.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.certificate.count({ where }),
    ]);

    return {
      certificates: certificates.map(this.mapCertificateDetail),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Retrieves certificate for download with strict authorization checks.
   */
  async getCertificateDownload(
    certificateId: string,
    currentUser?: CurrentUser,
  ): Promise<{ pdfBuffer: Buffer; filename: string }> {
    const certificate = await this.prisma.certificate.findUnique({
      where: { id: certificateId },
      include: {
        event: true,
        batch: true,
      },
    });

    if (!certificate) {
      throw new NotFoundException({
        code: ErrorCode.CERTIFICATE_NOT_FOUND,
        message: `Certificate with ID '${certificateId}' was not found.`,
      });
    }

    // Authorization check:
    // User must either hold `cert.generate` permission (admin/organizer) OR be the certificate recipient
    const hasGeneratePerm = currentUser?.permissions?.includes(PermissionCode.CERT_GENERATE);
    const isOwner =
      currentUser &&
      ((certificate.recipientId && currentUser.id === certificate.recipientId) ||
        (certificate.recipientEmail &&
          currentUser.email?.toLowerCase() === certificate.recipientEmail.toLowerCase()));

    if (!hasGeneratePerm && !isOwner) {
      throw new ForbiddenException({
        code: ErrorCode.FORBIDDEN,
        message: 'You are not authorized to download this certificate.',
      });
    }

    // 1. Missing File Detection (AUD-CERT-01): Verify recorded storage path and file presence on disk
    if (!certificate.storagePath || !this.storageService.hasCertificatePdf(certificate.storagePath)) {
      this.logger.error(
        `Issued certificate file is missing from storage for certificate '${certificate.id}'. Automatic regeneration refused to prevent unverifiable replacement.`,
      );
      throw new ConflictException({
        code: ErrorCode.CERTIFICATE_FILE_UNAVAILABLE,
        message:
          'The issued certificate file is currently unavailable in storage. Please contact the student branch administrator.',
      });
    }

    // 2. Document Integrity Check: Verify stored file SHA-256 against recorded database hash
    if (certificate.fileHash) {
      const integrityOk = await this.storageService.verifyFileIntegrity(
        certificate.storagePath,
        certificate.fileHash,
      );

      if (!integrityOk) {
        this.logger.warn(
          `Integrity verification failed on download for certificate '${certificate.id}'`,
        );
        throw new ConflictException({
          code: ErrorCode.CERTIFICATE_INTEGRITY_MISMATCH,
          message:
            'Certificate document integrity check failed. The stored file has been modified or corrupted.',
        });
      }
    }

    // 3. Validated Document Retrieval: Read verified buffer from storage jail
    const pdfBuffer = await this.storageService.getCertificatePdf(certificate.storagePath);
    const safeRecipient = certificate.recipientName.replace(/[^a-zA-Z0-9_-]/g, '_');
    return {
      pdfBuffer,
      filename: `certificate-${safeRecipient}.pdf`,
    };
  }

  /**
   * Retrieves all certificates issued to an authenticated user.
   */
  async listUserCertificates(userId: string, email: string) {
    const certificates = await this.prisma.certificate.findMany({
      where: {
        OR: [
          { recipientId: userId },
          { recipientEmail: email.toLowerCase().trim() },
        ],
        status: CertificateStatus.GENERATED,
      },
      include: {
        event: { select: { id: true, title: true, slug: true, startsAt: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return certificates.map((c) => ({
      id: c.id,
      eventId: c.eventId,
      eventTitle: c.event.title,
      eventSlug: c.event.slug,
      certificateType: c.certificateType,
      certificateNumber: c.certificateNumber,
      issueDate: c.issueDate,
      achievement: c.achievement,
      issuedAt: c.issuedAt ? c.issuedAt.toISOString() : null,
      createdAt: c.createdAt.toISOString(),
    }));
  }

  /**
   * Maps Prisma Certificate to CertificateDetail DTO.
   */
  private mapCertificateDetail(c: PrismaCertificate): CertificateDetail {
    return {
      id: c.id,
      batchId: c.batchId,
      eventId: c.eventId,
      recipientType: c.recipientType,
      recipientId: c.recipientId,
      guestRecipientId: (c as { guestRecipientId?: string | null }).guestRecipientId ?? null,
      recipientEmail: c.recipientEmail,
      recipientName: c.recipientName,
      certificateType: c.certificateType,
      certificateNumber: c.certificateNumber,
      issueDate: c.issueDate,
      achievement: c.achievement,
      status: c.status as CertificateStatus,
      fileSizeBytes: c.fileSizeBytes,
      errorReason: c.errorReason,
      retryCount: c.retryCount,
      issuedAt: c.issuedAt ? c.issuedAt.toISOString() : null,
      createdAt: c.createdAt.toISOString(),
    };
  }
}

