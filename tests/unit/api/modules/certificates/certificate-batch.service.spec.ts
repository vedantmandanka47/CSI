import { Test, TestingModule } from '@nestjs/testing';
import {
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  ConflictException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../../../../apps/api/src/infra/prisma/prisma.service.js';
import {
  ParticipantResolverService,
  CertificateNumberGeneratorService,
  CertificateStorageService,
  VerificationCodeService,
  CertificateBatchProcessorService,
  CertificateIssuanceService,
  CertificateTemplateEngineService,
} from '../../../../../apps/api/src/modules/certificates/index.js';
import {
  RecipientEligibilityMode,
  BatchStatus,
  CertificateStatus,
  CurrentUser,
  PermissionCode,
  ErrorCode,
  RegistrationStatus,
  SEAT_CONSUMING_STATUSES,
} from '@csi/shared';

describe('Certificate Batch Subsystem (M12 Unit Tests)', () => {
  let resolver: ParticipantResolverService;
  let numberGenerator: CertificateNumberGeneratorService;
  let storage: CertificateStorageService;
  let batchProcessor: CertificateBatchProcessorService;
  let issuanceService: CertificateIssuanceService;

  const mockPrisma = {
    event: {
      findUnique: jest.fn(),
    },
    user: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
    },
    eventGuest: {
      findMany: jest.fn(),
    },
    attendanceRecord: {
      findMany: jest.fn(),
    },
    registration: {
      findMany: jest.fn(),
    },
    certificateBatch: {
      create: jest.fn(),
      findUnique: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
      count: jest.fn(),
    },
    certificate: {
      create: jest.fn(),
      createMany: jest.fn(),
      findUnique: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
      groupBy: jest.fn(),
      count: jest.fn(),
    },
    idempotencyKey: {
      findUnique: jest.fn(),
      upsert: jest.fn(),
    },
    auditLog: {
      create: jest.fn(),
    },
    $transaction: jest.fn(),
  };

  const mockTemplateEngine = {
    validateTemplate: jest.fn((t) => t),
    renderCertificate: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    mockPrisma.$transaction.mockImplementation((cb: (tx: typeof mockPrisma) => Promise<unknown>) =>
      cb(mockPrisma),
    );

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ParticipantResolverService,
        CertificateNumberGeneratorService,
        CertificateStorageService,
        VerificationCodeService,
        CertificateBatchProcessorService,
        CertificateIssuanceService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: CertificateTemplateEngineService, useValue: mockTemplateEngine },
      ],
    }).compile();

    resolver = module.get<ParticipantResolverService>(ParticipantResolverService);
    numberGenerator = module.get<CertificateNumberGeneratorService>(CertificateNumberGeneratorService);
    storage = module.get<CertificateStorageService>(CertificateStorageService);
    batchProcessor = module.get<CertificateBatchProcessorService>(CertificateBatchProcessorService);
    issuanceService = module.get<CertificateIssuanceService>(CertificateIssuanceService);
  });

  describe('1. CertificateNumberGeneratorService', () => {
    it('should generate deterministic certificate numbers for identical inputs', () => {
      const num1 = numberGenerator.generateCertificateNumber(
        'web-bootcamp',
        'ananya@gcet.ac.in',
        'participation',
        2026,
      );
      const num2 = numberGenerator.generateCertificateNumber(
        'web-bootcamp',
        'ananya@gcet.ac.in',
        'participation',
        2026,
      );

      expect(num1).toBe(num2);
      expect(num1).toMatch(/^CSI-2026-WEBBOO-PART-[A-F0-9]{6}$/);
    });

    it('should generate different numbers for different emails or certificate types', () => {
      const num1 = numberGenerator.generateCertificateNumber(
        'web-bootcamp',
        'ananya@gcet.ac.in',
        'participation',
        2026,
      );
      const num2 = numberGenerator.generateCertificateNumber(
        'web-bootcamp',
        'rohit@gcet.ac.in',
        'participation',
        2026,
      );
      const num3 = numberGenerator.generateCertificateNumber(
        'web-bootcamp',
        'ananya@gcet.ac.in',
        'merit',
        2026,
      );

      expect(num1).not.toBe(num2);
      expect(num1).not.toBe(num3);
    });
  });

  describe('2. CertificateStorageService', () => {
    it('should save PDF buffer to disk with SHA-256 integrity hash', async () => {
      const dummyPdf = Buffer.from('%PDF-1.4 test certificate binary');
      const result = await storage.saveCertificatePdf('cert-test-123', dummyPdf, 'batch-456');

      expect(result.storagePath).toContain('cert-test-123.pdf');
      expect(result.fileHash).toHaveLength(64);
      expect(result.fileSizeBytes).toBe(dummyPdf.length);

      // Verify retrieval
      const retrieved = await storage.getCertificatePdf(result.storagePath);
      expect(retrieved.toString()).toBe(dummyPdf.toString());

      // Cleanup
      await storage.deleteCertificatePdf(result.storagePath);
    });

    it('should reject path traversal in certificateId', async () => {
      const dummyPdf = Buffer.from('%PDF-1.4 dummy');
      await expect(
        storage.saveCertificatePdf('../../etc/passwd', dummyPdf),
      ).rejects.toThrow(BadRequestException);
    });

    it('should reject path traversal in getCertificatePdf', async () => {
      await expect(
        storage.getCertificatePdf('../../passwords.txt'),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('3. ParticipantResolverService', () => {
    const mockEvent = {
      id: 'event-uuid-1',
      title: 'Full Stack Workshop',
      slug: 'full-stack-workshop',
    };

    it('should throw NotFoundException if event does not exist', async () => {
      mockPrisma.event.findUnique.mockResolvedValue(null);

      await expect(
        resolver.resolveEligibleParticipants(
          'non-existent-event',
          RecipientEligibilityMode.VERIFIED_ATTENDANCE,
        ),
      ).rejects.toThrow(NotFoundException);
    });

    it('should resolve only attendees with verified attendance', async () => {
      mockPrisma.event.findUnique.mockResolvedValue(mockEvent);
      mockPrisma.attendanceRecord.findMany.mockResolvedValue([
        { subjectType: 'member', subjectId: 'user-1', status: 'verified' },
        { subjectType: 'guest', subjectId: 'guest-1', status: 'verified' },
      ]);
      mockPrisma.user.findMany.mockResolvedValue([
        { id: 'user-1', name: 'Member Attendee', email: 'member@gcet.ac.in' },
      ]);
      mockPrisma.eventGuest.findMany.mockResolvedValue([
        { id: 'guest-1', name: 'Guest Attendee', email: 'guest@other.edu', college: 'Other Uni' },
      ]);

      const result = await resolver.resolveEligibleParticipants(
        mockEvent.id,
        RecipientEligibilityMode.VERIFIED_ATTENDANCE,
      );

      expect(result).toHaveLength(2);
      expect(result[0]?.recipientType).toBe('member');
      expect(result[0]?.recipientId).toBe('user-1');
      expect(result[0]?.guestRecipientId).toBeUndefined();
      expect(result[0]?.recipientEmail).toBe('member@gcet.ac.in');

      expect(result[1]?.recipientType).toBe('guest');
      expect(result[1]?.recipientId).toBeUndefined();
      expect(result[1]?.guestRecipientId).toBe('guest-1');
      expect(result[1]?.recipientEmail).toBe('guest@other.edu');
      expect(result[1]?.collegeName).toBe('Other Uni');
    });

    it('should deduplicate participants with duplicate emails', async () => {
      mockPrisma.event.findUnique.mockResolvedValue(mockEvent);
      mockPrisma.attendanceRecord.findMany.mockResolvedValue([
        { subjectType: 'member', subjectId: 'user-1', status: 'verified' },
        { subjectType: 'member', subjectId: 'user-1', status: 'verified' },
      ]);
      mockPrisma.user.findMany.mockResolvedValue([
        { id: 'user-1', name: 'Member Attendee', email: 'duplicate@gcet.ac.in' },
      ]);
      mockPrisma.eventGuest.findMany.mockResolvedValue([]);

      const result = await resolver.resolveEligibleParticipants(
        mockEvent.id,
        RecipientEligibilityMode.VERIFIED_ATTENDANCE,
      );

      expect(result).toHaveLength(1);
      expect(result[0]?.recipientEmail).toBe('duplicate@gcet.ac.in');
    });

    it('should resolve both REGISTERED and ATTENDED members and guests for ALL_REGISTERED mode (TASK-031 / F24)', async () => {
      mockPrisma.event.findUnique.mockResolvedValue(mockEvent);
      mockPrisma.registration.findMany.mockResolvedValue([
        {
          status: RegistrationStatus.REGISTERED,
          user: { id: 'user-reg', name: 'Registered Member', email: 'reg@gcet.ac.in' },
        },
        {
          status: RegistrationStatus.ATTENDED,
          user: { id: 'user-att', name: 'Attended Member', email: 'att@gcet.ac.in' },
        },
      ]);
      mockPrisma.eventGuest.findMany.mockResolvedValue([
        { id: 'guest-reg', name: 'Registered Guest', email: 'greg@external.edu', college: 'Uni A' },
        { id: 'guest-att', name: 'Attended Guest', email: 'gatt@external.edu', college: 'Uni B' },
      ]);

      const result = await resolver.resolveEligibleParticipants(
        mockEvent.id,
        RecipientEligibilityMode.ALL_REGISTERED,
      );

      expect(mockPrisma.registration.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            eventId: mockEvent.id,
            status: { in: [...SEAT_CONSUMING_STATUSES] },
          },
        }),
      );
      expect(mockPrisma.eventGuest.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            eventId: mockEvent.id,
            status: { in: [...SEAT_CONSUMING_STATUSES] },
          },
        }),
      );

      expect(result).toHaveLength(4);
      expect(result.map((r) => r.recipientEmail)).toEqual([
        'reg@gcet.ac.in',
        'att@gcet.ac.in',
        'greg@external.edu',
        'gatt@external.edu',
      ]);
    });
  });

  describe('4. CertificateBatchProcessorService', () => {
    it('should process pending certificates in batch and transition to completed', async () => {
      mockPrisma.certificateBatch.updateMany.mockResolvedValue({ count: 1 });
      mockPrisma.certificateBatch.findUnique.mockResolvedValue({
        id: 'batch-1',
        templateConfig: CertificateTemplateEngineService.DEFAULT_CSI_PARTICIPATION_TEMPLATE,
        event: { title: 'Test Event', category: 'workshop' },
      });

      mockPrisma.certificate.findMany
        .mockResolvedValueOnce([
          {
            id: 'cert-1',
            recipientName: 'Alice',
            recipientEmail: 'alice@gcet.ac.in',
            certificateNumber: 'CSI-2026-ALICE-01',
            issueDate: 'October 31, 2026',
            status: CertificateStatus.PENDING,
            retryCount: 0,
          },
        ])
        .mockResolvedValueOnce([]) // end of while loop
        .mockResolvedValueOnce([
          { status: CertificateStatus.GENERATED }, // for final count
        ]);

      mockTemplateEngine.renderCertificate.mockResolvedValue({
        pdfBuffer: Buffer.from('%PDF-1.4 rendered dummy'),
        metadata: { pageCount: 1 },
      });

      mockPrisma.certificate.update.mockResolvedValue({});
      mockPrisma.certificateBatch.update.mockResolvedValue({});

      await batchProcessor.processBatch('batch-1');

      expect(mockTemplateEngine.renderCertificate).toHaveBeenCalledTimes(1);
      expect(mockPrisma.certificateBatch.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'batch-1' },
          data: expect.objectContaining({
            status: BatchStatus.COMPLETED,
            successCount: 1,
            failedCount: 0,
          }),
        }),
      );
    });

    it('should isolate single-certificate failure and mark batch partially_completed', async () => {
      mockPrisma.certificateBatch.updateMany.mockResolvedValue({ count: 1 });
      mockPrisma.certificateBatch.findUnique.mockResolvedValue({
        id: 'batch-partial',
        templateConfig: CertificateTemplateEngineService.DEFAULT_CSI_PARTICIPATION_TEMPLATE,
        event: { title: 'Test Event', category: 'workshop' },
      });

      mockPrisma.certificate.findMany
        .mockResolvedValueOnce([
          {
            id: 'cert-fail',
            recipientName: 'Bob',
            recipientEmail: 'bob@gcet.ac.in',
            certificateNumber: 'CSI-2026-BOB-01',
            issueDate: 'October 31, 2026',
            status: CertificateStatus.PENDING,
            retryCount: 0,
          },
        ])
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([
          { status: CertificateStatus.FAILED },
        ]);

      mockTemplateEngine.renderCertificate.mockRejectedValue(new Error('Font embedding error'));

      mockPrisma.certificate.update.mockResolvedValue({});
      mockPrisma.certificateBatch.update.mockResolvedValue({});

      await batchProcessor.processBatch('batch-partial');

      expect(mockPrisma.certificate.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'cert-fail' },
          data: expect.objectContaining({
            status: CertificateStatus.FAILED,
            errorReason: 'Font embedding error',
          }),
        }),
      );

      expect(mockPrisma.certificateBatch.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'batch-partial' },
          data: expect.objectContaining({
            status: BatchStatus.FAILED,
            failedCount: 1,
          }),
        }),
      );
    });

    it('should clean up storage PDF if database update fails after saving certificate file (HR-010 / F39)', async () => {
      mockPrisma.certificateBatch.updateMany.mockResolvedValue({ count: 1 });
      mockPrisma.certificateBatch.findUnique.mockResolvedValue({
        id: 'batch-cleanup',
        templateConfig: CertificateTemplateEngineService.DEFAULT_CSI_PARTICIPATION_TEMPLATE,
        event: { title: 'AI Workshop', category: 'Technical' },
      });

      mockPrisma.certificate.findMany
        .mockResolvedValueOnce([
          {
            id: 'cert-db-crash',
            recipientName: 'Aryan Shah',
            recipientEmail: 'aryan@gcet.ac.in',
            issueDate: 'March 2026',
            certificateNumber: 'CSI-2026-AI-0001',
            status: CertificateStatus.PENDING,
            retryCount: 0,
          },
        ])
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([{ status: CertificateStatus.FAILED }]);

      mockTemplateEngine.renderCertificate.mockResolvedValue({
        pdfBuffer: Buffer.from('%PDF-1.4 test certificate'),
        fileHash: 'sha256hash123',
      });

      const deleteSpy = jest.spyOn(storage, 'deleteCertificatePdf');

      // First update marks PROCESSING, second update (to GENERATED) fails!
      mockPrisma.certificate.update
        .mockResolvedValueOnce({}) // marks PROCESSING
        .mockRejectedValueOnce(new Error('Prisma write timeout')) // fails marking GENERATED
        .mockResolvedValueOnce({}); // marks FAILED

      mockPrisma.certificateBatch.update.mockResolvedValue({});

      await batchProcessor.processBatch('batch-cleanup');

      expect(deleteSpy).toHaveBeenCalledWith('batch-cleanup/cert-db-crash.pdf');
      expect(mockPrisma.certificate.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'cert-db-crash' },
          data: expect.objectContaining({
            status: CertificateStatus.FAILED,
            errorReason: 'Prisma write timeout',
          }),
        }),
      );
    });

    it('should implement compare-and-swap claiming and skip execution if batch is already claimed by another active worker (F22)', async () => {
      mockPrisma.certificateBatch.updateMany.mockResolvedValueOnce({ count: 0 }); // CAS claim fails: another worker has the lock

      await batchProcessor.processBatch('batch-already-claimed');

      expect(mockPrisma.certificateBatch.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            id: 'batch-already-claimed',
            OR: expect.arrayContaining([
              expect.objectContaining({
                status: { in: [BatchStatus.PENDING, BatchStatus.PARTIALLY_COMPLETED] },
              }),
              expect.objectContaining({
                status: BatchStatus.PROCESSING,
                lockedBy: batchProcessor.getWorkerId(),
              }),
              expect.objectContaining({
                status: BatchStatus.PROCESSING,
                lockedAt: null,
              }),
              expect.objectContaining({
                status: BatchStatus.PROCESSING,
                lockedAt: expect.any(Object),
              }),
            ]),
          }),
          data: expect.objectContaining({
            status: BatchStatus.PROCESSING,
            lockedBy: batchProcessor.getWorkerId(),
            lockedAt: expect.any(Date),
          }),
        }),
      );

      // No certificates should be queried or rendered when claim fails
      expect(mockPrisma.certificate.findMany).not.toHaveBeenCalled();
      expect(mockTemplateEngine.renderCertificate).not.toHaveBeenCalled();
    });

    it('should claim and process an abandoned batch with an expired lease from a crashed predecessor (F22)', async () => {
      mockPrisma.certificateBatch.updateMany
        .mockResolvedValueOnce({ count: 1 }) // CAS claim succeeds on expired lease
        .mockResolvedValueOnce({ count: 1 }); // renewLease heartbeat succeeds

      mockPrisma.certificate.updateMany.mockResolvedValueOnce({ count: 1 }); // reset zombie cert

      mockPrisma.certificateBatch.findUnique.mockResolvedValue({
        id: 'batch-expired-lease',
        templateConfig: CertificateTemplateEngineService.DEFAULT_CSI_PARTICIPATION_TEMPLATE,
        event: { title: 'Cloud Summit', category: 'Conference' },
      });

      mockPrisma.certificate.findMany
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([{ status: CertificateStatus.GENERATED }]);

      mockPrisma.certificateBatch.update.mockResolvedValue({});

      await batchProcessor.processBatch('batch-expired-lease');

      expect(mockPrisma.certificateBatch.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            id: 'batch-expired-lease',
          }),
          data: expect.objectContaining({
            status: BatchStatus.PROCESSING,
            lockedBy: batchProcessor.getWorkerId(),
            lockedAt: expect.any(Date),
          }),
        }),
      );

      expect(mockPrisma.certificateBatch.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'batch-expired-lease' },
          data: expect.objectContaining({
            status: BatchStatus.COMPLETED,
            lockedBy: null,
            lockedAt: null,
          }),
        }),
      );
    });

    it('should acquire lease, reset zombie processing certificates, and record workerId and lockedAt (F22)', async () => {
      mockPrisma.certificateBatch.updateMany
        .mockResolvedValueOnce({ count: 1 }) // CAS claim succeeds
        .mockResolvedValueOnce({ count: 1 }); // renewLease heartbeat succeeds

      mockPrisma.certificate.updateMany.mockResolvedValueOnce({ count: 2 }); // reset zombie certificates

      mockPrisma.certificateBatch.findUnique.mockResolvedValue({
        id: 'batch-zombie-recovery',
        templateConfig: CertificateTemplateEngineService.DEFAULT_CSI_PARTICIPATION_TEMPLATE,
        event: { title: 'AI Symposium', category: 'Symposium' },
      });

      mockPrisma.certificate.findMany
        .mockResolvedValueOnce([]) // no pending certificates in chunk loop
        .mockResolvedValueOnce([{ status: CertificateStatus.GENERATED }]); // finalize query

      mockPrisma.certificateBatch.update.mockResolvedValue({});

      await batchProcessor.processBatch('batch-zombie-recovery');

      // Verify zombie processing certificates were reset to pending upon acquiring lease
      expect(mockPrisma.certificate.updateMany).toHaveBeenCalledWith({
        where: {
          batchId: 'batch-zombie-recovery',
          status: CertificateStatus.PROCESSING,
        },
        data: {
          status: CertificateStatus.PENDING,
        },
      });

      // Verify batch finalized and lease released
      expect(mockPrisma.certificateBatch.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'batch-zombie-recovery' },
          data: expect.objectContaining({
            status: BatchStatus.COMPLETED,
            lockedBy: null,
            lockedAt: null,
          }),
        }),
      );
    });

    it('should halt execution if lease renewal fails during chunk loop (lease lost or preempted) (F22)', async () => {
      mockPrisma.certificateBatch.updateMany
        .mockResolvedValueOnce({ count: 1 }) // CAS claim succeeds
        .mockResolvedValueOnce({ count: 0 }); // renewLease returns 0 (lease lost!)

      mockPrisma.certificate.updateMany.mockResolvedValueOnce({ count: 0 });
      mockPrisma.certificateBatch.findUnique.mockResolvedValue({
        id: 'batch-lease-lost',
        templateConfig: CertificateTemplateEngineService.DEFAULT_CSI_PARTICIPATION_TEMPLATE,
        event: { title: 'Hackathon', category: 'Competition' },
      });

      await batchProcessor.processBatch('batch-lease-lost');

      // Worker should have aborted without querying certificates for rendering
      expect(mockPrisma.certificate.findMany).not.toHaveBeenCalled();
      expect(mockTemplateEngine.renderCertificate).not.toHaveBeenCalled();
    });

    it('should gracefully drain active workers on application shutdown and reject new dispatches (DEP-15 / F22)', async () => {
      // 1. Process a batch normally first
      mockPrisma.certificateBatch.updateMany
        .mockResolvedValueOnce({ count: 1 })
        .mockResolvedValueOnce({ count: 1 });
      mockPrisma.certificate.updateMany.mockResolvedValueOnce({ count: 0 });
      mockPrisma.certificateBatch.findUnique.mockResolvedValue({
        id: 'batch-pre-shutdown',
        templateConfig: CertificateTemplateEngineService.DEFAULT_CSI_PARTICIPATION_TEMPLATE,
        event: { title: 'Web Summit', category: 'Seminar' },
      });
      mockPrisma.certificate.findMany
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([{ status: CertificateStatus.GENERATED }]);
      mockPrisma.certificateBatch.update.mockResolvedValue({});

      await batchProcessor.processBatch('batch-pre-shutdown');

      // 2. Trigger application shutdown hook
      await batchProcessor.onApplicationShutdown('SIGTERM');

      // 3. New dispatches should be safely rejected
      const warnSpy = jest.spyOn(Logger.prototype, 'warn');
      batchProcessor.dispatchBatch('batch-rejected-1');
      await batchProcessor.processBatch('batch-rejected-2');

      // Verify retryBatch throws BadRequestException
      await expect(batchProcessor.retryBatch('batch-rejected-3')).rejects.toThrow(
        BadRequestException,
      );

      expect(warnSpy).toHaveBeenCalledWith(
        expect.stringContaining('application is shutting down'),
      );
    });

    it('should release lock and mark batch partially completed with completedAt=null if interrupted mid-batch (F22)', async () => {
      mockPrisma.certificateBatch.updateMany
        .mockResolvedValueOnce({ count: 1 }) // CAS claim
        .mockResolvedValueOnce({ count: 1 }); // renewLease

      mockPrisma.certificate.updateMany.mockResolvedValueOnce({ count: 0 });
      mockPrisma.certificateBatch.findUnique.mockResolvedValue({
        id: 'batch-interrupted',
        templateConfig: CertificateTemplateEngineService.DEFAULT_CSI_PARTICIPATION_TEMPLATE,
        event: { title: 'Robotics Workshop', category: 'Workshop' },
      });

      mockPrisma.certificate.findMany
        .mockResolvedValueOnce([]) // chunk loop finishes
        .mockResolvedValueOnce([
          { status: CertificateStatus.GENERATED },
          { status: CertificateStatus.PENDING }, // 1 certificate still pending
        ]);

      mockPrisma.certificateBatch.update.mockResolvedValue({});

      await batchProcessor.processBatch('batch-interrupted');

      // Assert partially completed with null completedAt and released lock
      expect(mockPrisma.certificateBatch.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'batch-interrupted' },
          data: expect.objectContaining({
            status: BatchStatus.PARTIALLY_COMPLETED,
            completedAt: null,
            lockedBy: null,
            lockedAt: null,
            failureReason: expect.stringContaining('1 of 2 certificates remain pending'),
          }),
        }),
      );
    });
  });

  describe('5. CertificateIssuanceService', () => {
    it('should return cached response when idempotencyKey matches', async () => {
      const cachedResponse = {
        id: 'cached-batch-id',
        status: BatchStatus.COMPLETED,
        totalCount: 10,
      };

      mockPrisma.idempotencyKey.findUnique.mockResolvedValue({
        key: 'idempotent-key-123',
        response: cachedResponse,
      });

      const result = await issuanceService.createBatch(
        {
          eventId: 'e0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
          templateId: 'csi-default-participation',
          certificateType: 'participation',
          eligibilityMode: RecipientEligibilityMode.VERIFIED_ATTENDANCE,
          idempotencyKey: 'idempotent-key-123',
        },
        'user-admin-id',
      );

      expect(result).toEqual(cachedResponse);
      expect(mockPrisma.event.findUnique).not.toHaveBeenCalled();
    });

    it('should safely issue certificates to guests with recipientId=null and guestRecipientId=guest.id (TASK-012 / B06 / F21)', async () => {
      const eventId = 'e0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11';
      mockPrisma.idempotencyKey.findUnique.mockResolvedValue(null);
      mockPrisma.event.findUnique.mockResolvedValue({
        id: eventId,
        slug: 'guest-symposium',
        title: 'Guest Tech Symposium',
        category: 'symposium',
      });

      jest.spyOn(resolver, 'resolveEligibleParticipants').mockResolvedValue([
        {
          recipientType: 'member',
          recipientId: 'u-member-1',
          recipientEmail: 'member@gcet.ac.in',
          recipientName: 'Member Student',
          collegeName: 'GCET Engineering College',
        },
        {
          recipientType: 'guest',
          guestRecipientId: 'g-guest-1',
          recipientEmail: 'guest@external.edu',
          recipientName: 'External Guest',
          collegeName: 'External University',
        },
      ]);

      mockPrisma.certificateBatch.create.mockResolvedValue({
        id: 'batch-guest-1',
        eventId,
        templateId: 'csi-default-participation',
        certificateType: 'participation',
        status: BatchStatus.PENDING,
        totalCount: 2,
        successCount: 0,
        failedCount: 0,
        createdById: 'admin-id',
        createdAt: new Date(),
        updatedAt: new Date(),
        completedAt: null,
      });

      mockPrisma.certificate.findMany.mockResolvedValue([]);
      mockPrisma.certificate.createMany.mockResolvedValue({ count: 2 });
      mockPrisma.idempotencyKey.upsert.mockResolvedValue({});
      mockPrisma.auditLog.create.mockResolvedValue({});

      const result = await issuanceService.createBatch(
        {
          eventId,
          templateId: 'csi-default-participation',
          certificateType: 'participation',
          eligibilityMode: RecipientEligibilityMode.VERIFIED_ATTENDANCE,
        },
        'admin-id',
      );

      expect(result.id).toBe('batch-guest-1');
      expect(result.totalCount).toBe(2);

      // Verify createMany wrote recipientId: null for guest, and guestRecipientId: 'g-guest-1'
      expect(mockPrisma.certificate.createMany).toHaveBeenCalledWith(
        expect.objectContaining({
          data: [
            expect.objectContaining({
              recipientType: 'member',
              recipientId: 'u-member-1',
              guestRecipientId: null,
              recipientEmail: 'member@gcet.ac.in',
            }),
            expect.objectContaining({
              recipientType: 'guest',
              recipientId: null,
              guestRecipientId: 'g-guest-1',
              recipientEmail: 'guest@external.edu',
              metadata: expect.objectContaining({
                collegeName: 'External University',
              }),
            }),
          ],
        }),
      );
    });

    it('should reconcile batch totalCount and audit log count with actual createMany inserted count (TASK-030 / F23)', async () => {
      const eventId = 'e0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11';
      mockPrisma.idempotencyKey.findUnique.mockResolvedValue(null);
      mockPrisma.event.findUnique.mockResolvedValue({
        id: eventId,
        slug: 'ai-workshop',
        title: 'AI Workshop',
        category: 'workshop',
      });

      jest.spyOn(resolver, 'resolveEligibleParticipants').mockResolvedValue([
        {
          recipientType: 'member',
          recipientId: 'u-1',
          recipientEmail: 'one@gcet.ac.in',
          recipientName: 'Student One',
          collegeName: 'GCET Engineering College',
        },
        {
          recipientType: 'member',
          recipientId: 'u-2',
          recipientEmail: 'two@gcet.ac.in',
          recipientName: 'Student Two',
          collegeName: 'GCET Engineering College',
        },
      ]);

      mockPrisma.certificate.findMany.mockResolvedValue([]);
      const now = new Date();
      mockPrisma.certificateBatch.create.mockResolvedValue({
        id: 'batch-reconcile-1',
        eventId,
        templateId: 'csi-default-participation',
        certificateType: 'participation',
        status: BatchStatus.PENDING,
        totalCount: 2,
        successCount: 0,
        failedCount: 0,
        createdById: 'admin-id',
        createdAt: now,
        updatedAt: now,
        completedAt: null,
      });

      // Simulate 1 concurrent duplicate skipped by skipDuplicates: true -> only 1 inserted
      mockPrisma.certificate.createMany.mockResolvedValue({ count: 1 });
      mockPrisma.certificateBatch.update.mockResolvedValue({
        id: 'batch-reconcile-1',
        eventId,
        templateId: 'csi-default-participation',
        certificateType: 'participation',
        status: BatchStatus.PENDING,
        totalCount: 1,
        successCount: 0,
        failedCount: 0,
        createdById: 'admin-id',
        createdAt: now,
        updatedAt: now,
        completedAt: null,
      });
      mockPrisma.auditLog.create.mockResolvedValue({});
      mockPrisma.idempotencyKey.upsert.mockResolvedValue({});

      const result = await issuanceService.createBatch(
        {
          eventId,
          templateId: 'csi-default-participation',
          certificateType: 'participation',
          eligibilityMode: RecipientEligibilityMode.VERIFIED_ATTENDANCE,
          idempotencyKey: 'idem-reconcile-1',
        },
        'admin-id',
      );

      expect(result.totalCount).toBe(1);
      expect(mockPrisma.certificateBatch.update).toHaveBeenCalledWith({
        where: { id: 'batch-reconcile-1' },
        data: { totalCount: 1 },
      });
      expect(mockPrisma.auditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            afterJson: expect.objectContaining({
              recipient_count: 1,
            }),
          }),
        }),
      );
      expect(mockPrisma.idempotencyKey.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { key: 'idem-reconcile-1' },
          create: expect.objectContaining({
            response: expect.objectContaining({ totalCount: 1 }),
          }),
        }),
      );
    });

    it('should abort transaction and throw BadRequestException when createMany inserts 0 rows (TASK-030 / F23)', async () => {
      const eventId = 'e0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11';
      mockPrisma.idempotencyKey.findUnique.mockResolvedValue(null);
      mockPrisma.event.findUnique.mockResolvedValue({
        id: eventId,
        slug: 'ai-workshop',
        title: 'AI Workshop',
        category: 'workshop',
      });

      jest.spyOn(resolver, 'resolveEligibleParticipants').mockResolvedValue([
        {
          recipientType: 'member',
          recipientId: 'u-1',
          recipientEmail: 'one@gcet.ac.in',
          recipientName: 'Student One',
          collegeName: 'GCET Engineering College',
        },
      ]);

      mockPrisma.certificate.findMany.mockResolvedValue([]);
      mockPrisma.certificateBatch.create.mockResolvedValue({
        id: 'batch-zero-1',
        eventId,
        templateId: 'csi-default-participation',
        certificateType: 'participation',
        status: BatchStatus.PENDING,
        totalCount: 1,
        successCount: 0,
        failedCount: 0,
        createdById: 'admin-id',
        createdAt: new Date(),
        updatedAt: new Date(),
        completedAt: null,
      });
      mockPrisma.certificate.createMany.mockResolvedValue({ count: 0 });
      const dispatchSpy = jest.spyOn(batchProcessor, 'dispatchBatch');

      await expect(
        issuanceService.createBatch(
          {
            eventId,
            templateId: 'csi-default-participation',
            certificateType: 'participation',
            eligibilityMode: RecipientEligibilityMode.VERIFIED_ATTENDANCE,
            idempotencyKey: 'idem-zero-1',
          },
          'admin-id',
        ),
      ).rejects.toThrow(BadRequestException);

      expect(mockPrisma.idempotencyKey.upsert).not.toHaveBeenCalled();
      expect(dispatchSpy).not.toHaveBeenCalled();
    });

    it('should persist idempotencyKey inside the primary transaction and never dispatch on transaction failure (TASK-030 / F23)', async () => {
      const eventId = 'e0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11';
      mockPrisma.idempotencyKey.findUnique.mockResolvedValue(null);
      mockPrisma.event.findUnique.mockResolvedValue({
        id: eventId,
        slug: 'ai-workshop',
        title: 'AI Workshop',
        category: 'workshop',
      });

      jest.spyOn(resolver, 'resolveEligibleParticipants').mockResolvedValue([
        {
          recipientType: 'member',
          recipientId: 'u-1',
          recipientEmail: 'one@gcet.ac.in',
          recipientName: 'Student One',
          collegeName: 'GCET Engineering College',
        },
      ]);

      mockPrisma.certificate.findMany.mockResolvedValue([]);
      mockPrisma.certificateBatch.create.mockResolvedValue({
        id: 'batch-tx-idem-1',
        eventId,
        templateId: 'csi-default-participation',
        certificateType: 'participation',
        status: BatchStatus.PENDING,
        totalCount: 1,
        successCount: 0,
        failedCount: 0,
        createdById: 'admin-id',
        createdAt: new Date(),
        updatedAt: new Date(),
        completedAt: null,
      });
      mockPrisma.certificate.createMany.mockResolvedValue({ count: 1 });
      mockPrisma.auditLog.create.mockResolvedValue({});
      mockPrisma.idempotencyKey.upsert.mockRejectedValue(new Error('DB constraint error'));

      const dispatchSpy = jest.spyOn(batchProcessor, 'dispatchBatch');

      await expect(
        issuanceService.createBatch(
          {
            eventId,
            templateId: 'csi-default-participation',
            certificateType: 'participation',
            eligibilityMode: RecipientEligibilityMode.VERIFIED_ATTENDANCE,
            idempotencyKey: 'idem-tx-fail',
          },
          'admin-id',
        ),
      ).rejects.toThrow('DB constraint error');

      expect(mockPrisma.$transaction).toHaveBeenCalledTimes(1);
      expect(dispatchSpy).not.toHaveBeenCalled();
    });

    it('should enforce download authorization checks', async () => {
      const certId = 'c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a33';
      const mockCert = {
        id: certId,
        recipientId: 'recipient-user-id',
        recipientEmail: 'ananya@gcet.ac.in',
        recipientName: 'Ananya Sharma',
        storagePath: 'direct/cert-test.pdf',
        event: { title: 'Workshop', category: 'workshop' },
        batch: null,
      };

      mockPrisma.certificate.findUnique.mockResolvedValue(mockCert);

      // 1. Authorized admin with cert.generate
      const adminUser: CurrentUser = {
        id: 'admin-id',
        full_name: 'Admin User',
        email: 'admin@gcet.ac.in',
        status: 'active',
        roles: ['admin'],
        permissions: [PermissionCode.CERT_GENERATE],
      };

      // Mock storage has file
      jest.spyOn(storage, 'hasCertificatePdf').mockReturnValue(true);
      jest.spyOn(storage, 'getCertificatePdf').mockResolvedValue(Buffer.from('%PDF-1.4 test'));

      const adminDownload = await issuanceService.getCertificateDownload(certId, adminUser);
      expect(adminDownload.filename).toContain('Ananya_Sharma');

      // 2. Authorized recipient
      const recipientUser: CurrentUser = {
        id: 'recipient-user-id',
        full_name: 'Recipient User',
        email: 'ananya@gcet.ac.in',
        status: 'active',
        roles: ['member'],
        permissions: [],
      };

      const recipientDownload = await issuanceService.getCertificateDownload(certId, recipientUser);
      expect(recipientDownload.filename).toContain('Ananya_Sharma');

      // 3. Unauthorized third-party user
      const intruderUser: CurrentUser = {
        id: 'intruder-id',
        full_name: 'Intruder User',
        email: 'intruder@gcet.ac.in',
        status: 'active',
        roles: ['member'],
        permissions: [],
      };

      await expect(
        issuanceService.getCertificateDownload(certId, intruderUser),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw ConflictException (CERTIFICATE_FILE_UNAVAILABLE) when PDF file is missing from storage', async () => {
      const certId = 'c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a33';
      const mockCert = {
        id: certId,
        recipientId: 'recipient-user-id',
        recipientEmail: 'ananya@gcet.ac.in',
        recipientName: 'Ananya Sharma',
        storagePath: 'direct/cert-test.pdf',
        fileHash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
        event: { title: 'Workshop', category: 'workshop' },
        batch: null,
      };

      mockPrisma.certificate.findUnique.mockResolvedValue(mockCert);
      jest.spyOn(storage, 'hasCertificatePdf').mockReturnValue(false);

      const adminUser: CurrentUser = {
        id: 'admin-id',
        full_name: 'Admin User',
        email: 'admin@gcet.ac.in',
        status: 'active',
        roles: ['admin'],
        permissions: [PermissionCode.CERT_GENERATE],
      };

      try {
        await issuanceService.getCertificateDownload(certId, adminUser);
        fail('Expected ConflictException but none was thrown');
      } catch (err) {
        expect(err).toBeInstanceOf(ConflictException);
        const res = (err as ConflictException).getResponse() as Record<string, unknown>;
        expect(res.code).toBe(ErrorCode.CERTIFICATE_FILE_UNAVAILABLE);
      }

      // Verify NO automatic regeneration was attempted (AUD-CERT-01 fix)
      expect(mockTemplateEngine.renderCertificate).not.toHaveBeenCalled();
      // Verify database record was NOT mutated (fileHash remains unchanged)
      expect(mockPrisma.certificate.update).not.toHaveBeenCalled();
    });

    it('should throw ConflictException (CERTIFICATE_INTEGRITY_MISMATCH) when stored PDF fails hash check', async () => {
      const certId = 'c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a33';
      const mockCert = {
        id: certId,
        recipientId: 'recipient-user-id',
        recipientEmail: 'ananya@gcet.ac.in',
        recipientName: 'Ananya Sharma',
        storagePath: 'direct/cert-test.pdf',
        fileHash: 'expected-database-hash-12345',
        event: { title: 'Workshop', category: 'workshop' },
        batch: null,
      };

      mockPrisma.certificate.findUnique.mockResolvedValue(mockCert);
      jest.spyOn(storage, 'hasCertificatePdf').mockReturnValue(true);
      jest.spyOn(storage, 'verifyFileIntegrity').mockResolvedValue(false); // Tampered file!

      const adminUser: CurrentUser = {
        id: 'admin-id',
        full_name: 'Admin User',
        email: 'admin@gcet.ac.in',
        status: 'active',
        roles: ['admin'],
        permissions: [PermissionCode.CERT_GENERATE],
      };

      try {
        await issuanceService.getCertificateDownload(certId, adminUser);
        fail('Expected ConflictException but none was thrown');
      } catch (err) {
        expect(err).toBeInstanceOf(ConflictException);
        const res = (err as ConflictException).getResponse() as Record<string, unknown>;
        expect(res.code).toBe(ErrorCode.CERTIFICATE_INTEGRITY_MISMATCH);
      }
    });

    it('should throw NotFoundException when certificate does not exist', async () => {
      mockPrisma.certificate.findUnique.mockResolvedValue(null);

      const adminUser: CurrentUser = {
        id: 'admin-id',
        full_name: 'Admin User',
        email: 'admin@gcet.ac.in',
        status: 'active',
        roles: ['admin'],
        permissions: [PermissionCode.CERT_GENERATE],
      };

      await expect(
        issuanceService.getCertificateDownload('non-existent-cert-id', adminUser),
      ).rejects.toThrow(NotFoundException);
    });

    it('should strictly deny unauthorized user even if the certificate file is missing', async () => {
      const certId = 'c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a33';
      const mockCert = {
        id: certId,
        recipientId: 'recipient-user-id',
        recipientEmail: 'ananya@gcet.ac.in',
        recipientName: 'Ananya Sharma',
        storagePath: 'direct/cert-test.pdf',
        event: { title: 'Workshop', category: 'workshop' },
        batch: null,
      };

      mockPrisma.certificate.findUnique.mockResolvedValue(mockCert);
      // File is missing from disk
      jest.spyOn(storage, 'hasCertificatePdf').mockReturnValue(false);

      const intruderUser: CurrentUser = {
        id: 'intruder-id',
        full_name: 'Intruder User',
        email: 'intruder@gcet.ac.in',
        status: 'active',
        roles: ['member'],
        permissions: [],
      };

      // Must fail with ForbiddenException (403), NOT ConflictException (409)
      await expect(
        issuanceService.getCertificateDownload(certId, intruderUser),
      ).rejects.toThrow(ForbiddenException);
    });
  });
});
