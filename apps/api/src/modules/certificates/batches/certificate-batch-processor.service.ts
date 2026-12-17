import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  OnApplicationShutdown,
} from '@nestjs/common';
import { hostname } from 'os';
import { randomUUID } from 'crypto';
import { PrismaService } from '../../../infra/prisma/prisma.service.js';
import { CertificateTemplateEngineService } from '../templates/certificate-template-engine.service.js';
import { CertificateStorageService } from '../storage/certificate-storage.service.js';
import { VerificationCodeService } from '../verification/verification-code.service.js';
import {
  CertificateTemplateConfig,
  CertificateData,
  BatchStatus,
  CertificateStatus,
  CertificateBatchResponse,
} from '@csi/shared';

export const DEFAULT_BATCH_LEASE_TIMEOUT_MS = 5 * 60 * 1000; // 5 minutes
export const DEFAULT_BATCH_SHUTDOWN_TIMEOUT_MS = 10 * 1000; // 10 seconds

@Injectable()
export class CertificateBatchProcessorService implements OnApplicationShutdown {
  private readonly logger = new Logger(CertificateBatchProcessorService.name);
  private readonly chunkSize = 10;
  private readonly activeWorkers = new Map<string, Promise<void>>();
  private workerId = `${hostname()}-${process.pid}-${randomUUID().slice(0, 8)}`;
  private leaseTimeoutMs = DEFAULT_BATCH_LEASE_TIMEOUT_MS;
  private shutdownTimeoutMs = DEFAULT_BATCH_SHUTDOWN_TIMEOUT_MS;
  private isShuttingDown = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly templateEngine: CertificateTemplateEngineService,
    private readonly storageService: CertificateStorageService,
    private readonly verificationCodeService: VerificationCodeService,
  ) {}

  /**
   * Retrieves the current unique worker ID.
   */
  getWorkerId(): string {
    return this.workerId;
  }

  /**
   * Overrides worker ID for concurrency / collision testing.
   */
  setWorkerIdForTesting(workerId: string): void {
    this.workerId = workerId;
  }

  /**
   * Overrides lease timeout for testing recovery scenarios.
   */
  setLeaseTimeoutForTesting(timeoutMs: number): void {
    this.leaseTimeoutMs = timeoutMs;
  }

  /**
   * Overrides shutdown timeout for testing graceful drain.
   */
  setShutdownTimeoutForTesting(timeoutMs: number): void {
    this.shutdownTimeoutMs = timeoutMs;
  }

  /**
   * Graceful application shutdown lifecycle hook (DEP-15 / TASK-029).
   * Refuses new batch dispatch and drains active background workers within shutdown timeout.
   */
  async onApplicationShutdown(signal?: string): Promise<void> {
    this.isShuttingDown = true;
    const activeCount = this.activeWorkers.size;
    if (activeCount > 0) {
      this.logger.log(
        `Graceful shutdown initiated (${signal || 'SIGTERM'}). Awaiting ${activeCount} active batch worker(s)...`,
      );
      const drainPromise = Promise.allSettled(Array.from(this.activeWorkers.values()));
      const timeoutPromise = new Promise<void>((resolve) =>
        setTimeout(resolve, this.shutdownTimeoutMs),
      );
      await Promise.race([drainPromise, timeoutPromise]);
      this.logger.log('Active certificate batch workers drained or timed out.');
    }
  }

  /**
   * Dispatches asynchronous batch processing in the background without blocking the HTTP request.
   */
  dispatchBatch(batchId: string): void {
    if (this.isShuttingDown) {
      this.logger.warn(`Rejecting dispatch of batch '${batchId}': application is shutting down.`);
      return;
    }

    setImmediate(async () => {
      try {
        await this.processBatch(batchId);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        this.logger.error(`Background worker failed for batch '${batchId}': ${msg}`);
      }
    });
  }

  /**
   * Executes batch certificate generation in memory-bounded chunks with failure isolation.
   * If an active worker is already running for the batch locally, returns the active worker promise.
   */
  async processBatch(batchId: string): Promise<void> {
    if (this.isShuttingDown) {
      this.logger.warn(`Rejecting processBatch for '${batchId}': application is shutting down.`);
      return;
    }

    const existing = this.activeWorkers.get(batchId);
    if (existing) {
      this.logger.log(`Batch '${batchId}' is already being processed locally. Awaiting active worker.`);
      return existing;
    }

    const workerPromise = this.executeBatch(batchId);
    this.activeWorkers.set(batchId, workerPromise);

    try {
      await workerPromise;
    } finally {
      this.activeWorkers.delete(batchId);
    }
  }

  /**
   * Renews the distributed worker lease heartbeat in the database.
   */
  private async renewLease(batchId: string): Promise<boolean> {
    try {
      const res = await this.prisma.certificateBatch.updateMany({
        where: {
          id: batchId,
          status: BatchStatus.PROCESSING,
          lockedBy: this.workerId,
        },
        data: {
          lockedAt: new Date(),
        },
      });
      return res.count > 0;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      this.logger.error(`Failed to renew lease for batch '${batchId}': ${msg}`);
      return false;
    }
  }

  /**
   * Internal execution logic for chunked certificate processing with durable leases.
   */
  private async executeBatch(batchId: string): Promise<void> {
    try {
      const leaseThreshold = new Date(Date.now() - this.leaseTimeoutMs);

      // 1. Concurrency control: Atomic compare-and-swap claiming (TASK-029 / F22)
      // Claim batch if:
      //  - status in ('pending', 'partially_completed')
      //  - OR (status = 'processing' AND lockedBy = this.workerId)
      //  - OR (status = 'processing' AND lockedAt IS NULL)
      //  - OR (status = 'processing' AND lockedAt < leaseThreshold [expired lease of crashed worker])
      const updated = await this.prisma.certificateBatch.updateMany({
        where: {
          id: batchId,
          OR: [
            {
              status: { in: [BatchStatus.PENDING, BatchStatus.PARTIALLY_COMPLETED] },
            },
            {
              status: BatchStatus.PROCESSING,
              lockedBy: this.workerId,
            },
            {
              status: BatchStatus.PROCESSING,
              lockedAt: null,
            },
            {
              status: BatchStatus.PROCESSING,
              lockedAt: { lt: leaseThreshold },
            },
          ],
        },
        data: {
          status: BatchStatus.PROCESSING,
          lockedBy: this.workerId,
          lockedAt: new Date(),
        },
      });

      if (updated.count === 0) {
        this.logger.log(
          `Batch '${batchId}' was already claimed by another active worker or is not in processable state.`,
        );
        return;
      }

      // Recover any zombie processing certificates left by an interrupted predecessor
      await this.prisma.certificate.updateMany({
        where: {
          batchId,
          status: CertificateStatus.PROCESSING,
        },
        data: {
          status: CertificateStatus.PENDING,
        },
      });

      const batch = await this.prisma.certificateBatch.findUnique({
        where: { id: batchId },
        include: { event: true },
      });

      if (!batch) {
        throw new NotFoundException(`Certificate batch '${batchId}' not found.`);
      }

      const templateConfig = batch.templateConfig as unknown as CertificateTemplateConfig;

      // 2. Process pending certificates in chunks to control memory
      while (true) {
        if (this.isShuttingDown) {
          this.logger.warn(
            `Worker '${this.workerId}' halting batch '${batchId}' processing due to application shutdown.`,
          );
          break;
        }

        // Renew lease heartbeat before processing chunk
        const leaseRenewed = await this.renewLease(batchId);
        if (!leaseRenewed) {
          this.logger.warn(
            `Worker '${this.workerId}' lost lease for batch '${batchId}'. Halting execution.`,
          );
          return;
        }

        const pendingCertificates = await this.prisma.certificate.findMany({
          where: {
            batchId,
            status: CertificateStatus.PENDING,
          },
          take: this.chunkSize,
        });

        if (pendingCertificates.length === 0) {
          break;
        }

        for (const cert of pendingCertificates) {
          if (this.isShuttingDown) {
            this.logger.warn(
              `Worker '${this.workerId}' interrupted mid-chunk for batch '${batchId}' due to shutdown.`,
            );
            break;
          }

          let savedFile: { storagePath: string; fileHash: string; fileSizeBytes: number } | null = null;
          try {
            // Mark certificate processing
            await this.prisma.certificate.update({
              where: { id: cert.id },
              data: { status: CertificateStatus.PROCESSING },
            });

            // Generate high-entropy Crockford Base32 verification code (M13)
            const rawVerificationCode = this.verificationCodeService.generateVerificationCode();
            const formattedVerificationCode =
              this.verificationCodeService.formatVerificationCode(rawVerificationCode);
            const verificationCodeHash =
              this.verificationCodeService.hashVerificationCode(rawVerificationCode);
            const verificationUrl =
              this.verificationCodeService.buildVerificationUrl(formattedVerificationCode);

            const metadataObj =
              typeof cert.metadata === 'object' && cert.metadata !== null
                ? (cert.metadata as Record<string, string>)
                : undefined;

            const certData: CertificateData = {
              recipient_name: cert.recipientName,
              recipient_id:
                cert.recipientId ||
                (cert as { guestRecipientId?: string | null }).guestRecipientId ||
                cert.id,
              event_title: batch.event.title,
              event_category: batch.event.category,
              issue_date: cert.issueDate,
              achievement: cert.achievement || undefined,
              certificate_number: cert.certificateNumber,
              verification_code: formattedVerificationCode,
              verification_url: verificationUrl,
              college_name: metadataObj?.collegeName || 'GCET Engineering College',
              custom_placeholders: metadataObj,
            };

            // Render PDF via Pure JS Engine
            const rendered = await this.templateEngine.renderCertificate(
              templateConfig,
              certData,
            );

            // Persist to safe disk storage
            savedFile = await this.storageService.saveCertificatePdf(
              cert.id,
              rendered.pdfBuffer,
              batchId,
            );

            // Mark certificate generated with anti-forgery verification hash
            await this.prisma.certificate.update({
              where: { id: cert.id },
              data: {
                status: CertificateStatus.GENERATED,
                verificationCodeHash,
                storagePath: savedFile.storagePath,
                fileHash: savedFile.fileHash,
                fileSizeBytes: savedFile.fileSizeBytes,
                errorReason: null,
                issuedAt: new Date(),
              },
            });
          } catch (err: unknown) {
            // Compensating storage cleanup if DB update or subsequent step fails after saving PDF (HR-010 / F39)
            if (savedFile) {
              await this.storageService.deleteCertificatePdf(savedFile.storagePath).catch(() => {});
            }

            const errorMsg = err instanceof Error ? err.message : String(err);
            this.logger.warn(
              `Failed generating certificate '${cert.id}' for '${cert.recipientEmail}': ${errorMsg}`,
            );

            await this.prisma.certificate.update({
              where: { id: cert.id },
              data: {
                status: CertificateStatus.FAILED,
                errorReason: errorMsg,
                retryCount: { increment: 1 },
              },
            }).catch(() => {});
          }
        }
      }

      // 3. Finalize batch summary status and release lease
      await this.finalizeBatchStatus(batchId);
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : String(err);
      this.logger.error(`Batch '${batchId}' execution failed unexpectedly: ${errorMsg}`);
      // Safely release worker lease so it can be reclaimed/retried
      await this.prisma.certificateBatch.updateMany({
        where: { id: batchId, lockedBy: this.workerId },
        data: {
          lockedBy: null,
          lockedAt: null,
          status: BatchStatus.PARTIALLY_COMPLETED,
          failureReason: `Worker error: ${errorMsg}`,
        },
      }).catch(() => {});
      throw err;
    } finally {
      this.activeWorkers.delete(batchId);
    }
  }

  /**
   * Retries all eligible failed certificates within a batch.
   */
  async retryBatch(batchId: string, maxRetries: number = 3): Promise<CertificateBatchResponse> {
    if (this.isShuttingDown) {
      throw new BadRequestException('Application is shutting down. Cannot retry batch.');
    }

    const batch = await this.prisma.certificateBatch.findUnique({
      where: { id: batchId },
    });

    if (!batch) {
      throw new NotFoundException(`Batch '${batchId}' not found.`);
    }

    const eligibleCerts = await this.prisma.certificate.findMany({
      where: {
        batchId,
        OR: [
          { status: CertificateStatus.FAILED, retryCount: { lt: maxRetries } },
          { status: CertificateStatus.PROCESSING }, // Recover zombie processing certificates (AUD-CERT-03)
          { status: CertificateStatus.PENDING },
        ],
      },
    });

    if (eligibleCerts.length === 0) {
      throw new BadRequestException(
        `No eligible failed or interrupted certificates found for retry (max retries: ${maxRetries}).`,
      );
    }

    // Reset eligible certificates to pending
    await this.prisma.certificate.updateMany({
      where: {
        id: { in: eligibleCerts.map((c) => c.id) },
      },
      data: {
        status: CertificateStatus.PENDING,
        errorReason: null,
      },
    });

    // Mark batch processing and clear lease so it can be claimed
    await this.prisma.certificateBatch.update({
      where: { id: batchId },
      data: {
        status: BatchStatus.PROCESSING,
        failureReason: null,
        lockedBy: null,
        lockedAt: null,
      },
    });

    // Dispatch background processor
    this.dispatchBatch(batchId);

    return this.getBatchProgress(batchId);
  }

  /**
   * Finalizes the state, progress counts, and lease release of a batch.
   */
  private async finalizeBatchStatus(batchId: string): Promise<void> {
    const certificates = await this.prisma.certificate.findMany({
      where: { batchId },
      select: { status: true },
    });

    const totalCount = certificates.length;
    const successCount = certificates.filter((c) => c.status === CertificateStatus.GENERATED).length;
    const failedCount = certificates.filter((c) => c.status === CertificateStatus.FAILED).length;
    const pendingCount = certificates.filter(
      (c) => c.status === CertificateStatus.PENDING || c.status === CertificateStatus.PROCESSING,
    ).length;

    let finalStatus: BatchStatus = BatchStatus.COMPLETED;
    let failureReason: string | null = null;
    let completedAt: Date | null = new Date();

    if (pendingCount > 0) {
      // Processing was interrupted (e.g., shutdown) before all certificates finished
      finalStatus = BatchStatus.PARTIALLY_COMPLETED;
      failureReason = `${pendingCount} of ${totalCount} certificates remain pending.`;
      completedAt = null;
    } else if (failedCount > 0 && successCount > 0) {
      finalStatus = BatchStatus.PARTIALLY_COMPLETED;
      failureReason = `${failedCount} of ${totalCount} certificates encountered errors during generation.`;
    } else if (failedCount > 0 && successCount === 0) {
      finalStatus = BatchStatus.FAILED;
      failureReason = `All ${failedCount} certificates failed during generation.`;
    }

    await this.prisma.certificateBatch.update({
      where: { id: batchId },
      data: {
        status: finalStatus,
        totalCount,
        successCount,
        failedCount,
        failureReason,
        lockedBy: null,
        lockedAt: null,
        completedAt,
      },
    });
  }

  /**
   * Computes the real-time progress and status of a batch.
   */
  async getBatchProgress(batchId: string): Promise<CertificateBatchResponse> {
    const batch = await this.prisma.certificateBatch.findUnique({
      where: { id: batchId },
    });

    if (!batch) {
      throw new NotFoundException(`Batch with ID '${batchId}' was not found.`);
    }

    const certCounts = await this.prisma.certificate.groupBy({
      by: ['status'],
      where: { batchId },
      _count: { status: true },
    });

    let success = 0;
    let failed = 0;
    let pending = 0;
    let processing = 0;

    for (const group of certCounts) {
      if (group.status === CertificateStatus.GENERATED) success += group._count.status;
      if (group.status === CertificateStatus.FAILED) failed += group._count.status;
      if (group.status === CertificateStatus.PENDING) pending += group._count.status;
      if (group.status === CertificateStatus.PROCESSING) processing += group._count.status;
    }

    const total = batch.totalCount || (success + failed + pending + processing);
    const progressPercent = total > 0 ? Math.round(((success + failed) / total) * 100) : 0;

    return {
      id: batch.id,
      eventId: batch.eventId,
      templateId: batch.templateId,
      certificateType: batch.certificateType,
      status: batch.status as BatchStatus,
      totalCount: total,
      successCount: success,
      failedCount: failed,
      progressPercent,
      createdById: batch.createdById,
      failureReason: batch.failureReason,
      createdAt: batch.createdAt.toISOString(),
      updatedAt: batch.updatedAt.toISOString(),
      completedAt: batch.completedAt ? batch.completedAt.toISOString() : null,
    };
  }
}
