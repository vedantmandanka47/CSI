import { access } from './library.js';
import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../../infra/prisma/prisma.service.js';
import { WorkspacesService } from './workspaces.service.js';
import { WorkspaceAssetStorageService } from './workspace-asset-storage.service.js';
import { normalizePagination } from '../../common/utils/pagination.util.js';
import { createHash, randomUUID } from 'crypto';
import {
  RoleCode,
  ErrorCode,
  UploadAssetInput,
  ReviewAssetInput,
  AssetResponse,
  AssetListResponse,
  AssetStatus,
  MAX_ASSET_FILE_SIZE_BYTES,
} from '@csi/shared';

@Injectable()
export class AssetsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly workspacesService: WorkspacesService,
    private readonly storageService: WorkspaceAssetStorageService,
  ) {}

  /**
   * Parse base64 string or data URI into binary Buffer with size and charset validation
   */
  private parseBase64(input: string): { buffer: Buffer; mimeType?: string } {
    const trimmed = input.trim();
    if (!trimmed) {
      throw new BadRequestException({
        code: ErrorCode.VALIDATION_ERROR,
        message: 'File content (base64) cannot be empty',
      });
    }

    let rawBase64 = trimmed;
    let mimeType: string | undefined;

    const dataUriMatch = trimmed.match(/^data:([^;]+(?:;[^;]+)*)?;base64,(.+)$/s);
    if (dataUriMatch && dataUriMatch[2]) {
      if (dataUriMatch[1]) {
        mimeType = dataUriMatch[1].split(';')[0]?.trim();
      }
      rawBase64 = dataUriMatch[2].trim();
    }

    // Validate base64 character set
    const sanitized = rawBase64.replace(/\s+/g, '');
    const base64Regex = /^[A-Za-z0-9+/]+={0,2}$/;
    if (sanitized.length === 0 || sanitized.length % 4 !== 0 || !base64Regex.test(sanitized)) {
      throw new BadRequestException({
        code: ErrorCode.VALIDATION_ERROR,
        message: 'Invalid base64 payload provided for asset upload',
      });
    }

    const buffer = Buffer.from(sanitized, 'base64');
    if (buffer.length === 0) {
      throw new BadRequestException({
        code: ErrorCode.VALIDATION_ERROR,
        message: 'Uploaded file cannot be empty',
      });
    }

    if (buffer.length > MAX_ASSET_FILE_SIZE_BYTES) {
      throw new BadRequestException({
        code: ErrorCode.ASSET_FILE_TOO_LARGE,
        message: `File exceeds maximum allowed size of 10 MB (${buffer.length} bytes)`,
      });
    }

    return { buffer, mimeType };
  }

  /**
   * Upload and register a new committee media asset (poster, banner, copy, document)
   */
  async uploadAsset(
    userId: string,
    userRoles: RoleCode[],
    committeeCode: string,
    input: UploadAssetInput,
    ip?: string,
  ): Promise<AssetResponse> {
    const { committee } = await this.workspacesService.validateCommitteeAccess(
      userId,
      userRoles,
      committeeCode,
    );

    if(committeeCode==='motion')throw new BadRequestException('Use Motion library submissions for time-limited media.');
    if (input.eventId) {
      const event = await this.prisma.event.findUnique({
        where: { id: input.eventId },
      });
      if (!event || event.filesClosed) {
        throw new NotFoundException({
          code: ErrorCode.EVENT_NOT_FOUND,
          message: `Event '${input.eventId}' not found`,
        });
      }
    }

    if (input.taskId) {
      const task = await this.prisma.task.findFirst({
        where: { id: input.taskId, committeeId: committee.id,OR:[{eventId:null},{event:{filesClosed:false}}] },
      });
      if (!task) {
        throw new NotFoundException({
          code: ErrorCode.TASK_NOT_FOUND,
          message: `Task '${input.taskId}' not found in committee '${committeeCode}'`,
        });
      }
    }

    const { buffer, mimeType } = this.parseBase64(input.fileBase64);
    const assetId = randomUUID();

    // Persist file into committee-jailed storage with SHA-256 hash & magic-byte validation
    const saved = await this.storageService.saveAssetFile(
      committee.id,
      assetId,
      input.fileName,
      buffer,
      mimeType,
    );

    try {
      const asset = await this.prisma.$transaction(async (tx) => {
        if (input.eventId || input.taskId) {
          await tx.$executeRaw`SELECT pg_advisory_xact_lock(74281903)`;
          const linked = input.taskId ? await tx.task.findFirstOrThrow({
            where: { id: input.taskId, committeeId: committee.id },
          }) : null;
          if (linked?.eventId && input.eventId && linked.eventId !== input.eventId)
            throw new BadRequestException('Task belongs to another event.');
          const eventId = input.eventId ?? linked?.eventId;
          if (eventId && !(await tx.event.count({ where: { id: eventId, filesClosed: false } })))
            throw new NotFoundException('Event is closed.');
        }
        const created = await tx.committeeAsset.create({
          data: {
            id: assetId,
            committeeId: committee.id,
            eventId: input.eventId ?? null,
            taskId: input.taskId ?? null,
            title: input.title,
            category: input.category,
            fileName: input.fileName,
            storagePath: saved.storagePath,
            fileSizeBytes: saved.fileSizeBytes,
            mimeType: saved.mimeType,
            fileHash: saved.fileHash,
            status: AssetStatus.DRAFT,
            uploadedById: userId,
          },
          include: {
            committee: true,
            event: true,
            uploadedBy: { select: { id: true, name: true, email: true } },
          },
        });

        await tx.auditLog.create({
          data: {
            action: 'asset.uploaded',
            targetType: 'asset',
            targetId: created.id,
            actorId: userId,
            ip: ip ?? '127.0.0.1',
            afterJson: {
              assetId: created.id,
              committeeCode: committee.code,
              fileName: created.fileName,
              category: created.category,
              fileSizeBytes: created.fileSizeBytes,
              fileHash: created.fileHash,
            },
          },
        });

        return created;
      });

      return {
        id: asset.id,
        committeeId: asset.committeeId,
        committeeCode: asset.committee.code,
        eventId: asset.eventId,
        eventTitle: asset.event?.title ?? null,
        taskId: asset.taskId,
        title: asset.title,
        category: asset.category as AssetResponse['category'],
        fileName: asset.fileName,
        fileSizeBytes: asset.fileSizeBytes,
        mimeType: asset.mimeType,
        fileHash: asset.fileHash,
        status: asset.status as AssetResponse['status'],
        reviewNotes: null,
        reviewedById: null,
        reviewedBy: null,
        reviewedAt: null,
        uploadedById: asset.uploadedById,
        uploadedBy: {
          id: asset.uploadedBy.id,
          fullName: asset.uploadedBy.name,
          email: asset.uploadedBy.email,
        },
        createdAt: asset.createdAt.toISOString(),
        updatedAt: asset.updatedAt.toISOString(),
      };
    } catch (err) {
      // Reconcile filesystem write with database failure: remove orphaned file if database or audit log fails (HR-010)
      try {
        await this.storageService.deleteAssetFile(saved.storagePath);
      } catch {
        // Ignore secondary storage deletion failure during error handling
      }
      throw err;
    }
  }

  /**
   * List assets for a committee with bounded pagination
   */
  async getAssets(
    userId: string,
    userRoles: RoleCode[],
    committeeCode: string,
    filters?: {
      category?: string;
      status?: string;
      eventId?: string;
      page?: number | string;
      limit?: number | string;
    },
  ): Promise<AssetListResponse> {
    const { committee } = await this.workspacesService.validateCommitteeAccess(
      userId,
      userRoles,
      committeeCode,
    );

    const where: {
      committeeId: string;
      category?: string;
      status?: string;
      eventId?: string;
    } = {
      committeeId: committee.id,
    };

    if (filters?.category) where.category = filters.category;
    if (filters?.status) where.status = filters.status;
    if (filters?.eventId) where.eventId = filters.eventId;

    const { skip, take } = normalizePagination(filters?.page, filters?.limit);

    const [assets, totalCount] = await Promise.all([
      this.prisma.committeeAsset.findMany({
        where,
        include: {
          committee: true,
          event: true,
          uploadedBy: { select: { id: true, name: true, email: true } },
          reviewedBy: { select: { id: true, name: true, email: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take,
      }),
      typeof this.prisma.committeeAsset.count === 'function'
        ? this.prisma.committeeAsset.count({ where })
        : Promise.resolve(undefined),
    ]);

    return {
      assets: assets.map((a) => ({
        id: a.id,
        committeeId: a.committeeId,
        committeeCode: a.committee.code,
        eventId: a.eventId,
        eventTitle: a.event?.title ?? null,
        taskId: a.taskId,
        title: a.title,
        category: a.category as AssetResponse['category'],
        fileName: a.fileName,
        fileSizeBytes: a.fileSizeBytes,
        mimeType: a.mimeType,
        fileHash: a.fileHash,
        status: a.status as AssetResponse['status'],
        reviewNotes: a.reviewNotes,
        reviewedById: a.reviewedById,
        reviewedBy: a.reviewedBy
          ? { id: a.reviewedBy.id, fullName: a.reviewedBy.name, email: a.reviewedBy.email }
          : null,
        reviewedAt: a.reviewedAt ? a.reviewedAt.toISOString() : null,
        uploadedById: a.uploadedById,
        uploadedBy: {
          id: a.uploadedBy.id,
          fullName: a.uploadedBy.name,
          email: a.uploadedBy.email,
        },
        createdAt: a.createdAt.toISOString(),
        updatedAt: a.updatedAt.toISOString(),
      })),
      total: totalCount ?? assets.length,
    };
  }

  /**
   * Get single asset by ID
   */
  async getAssetById(
    userId: string,
    userRoles: RoleCode[],
    committeeCode: string,
    assetId: string,
  ): Promise<AssetResponse> {
    const { committee } = await this.workspacesService.validateCommitteeAccess(
      userId,
      userRoles,
      committeeCode,
    );

    const asset = await this.prisma.committeeAsset.findFirst({
      where: { id: assetId, committeeId: committee.id },
      include: {
        committee: true,
        event: true,
        uploadedBy: { select: { id: true, name: true, email: true } },
        reviewedBy: { select: { id: true, name: true, email: true } },
      },
    });

    if (!asset) {
      throw new NotFoundException({
        code: ErrorCode.ASSET_NOT_FOUND,
        message: `Asset '${assetId}' not found in committee '${committeeCode}'`,
      });
    }

    return {
      id: asset.id,
      committeeId: asset.committeeId,
      committeeCode: asset.committee.code,
      eventId: asset.eventId,
      eventTitle: asset.event?.title ?? null,
      taskId: asset.taskId,
      title: asset.title,
      category: asset.category as AssetResponse['category'],
      fileName: asset.fileName,
      fileSizeBytes: asset.fileSizeBytes,
      mimeType: asset.mimeType,
      fileHash: asset.fileHash,
      status: asset.status as AssetResponse['status'],
      reviewNotes: asset.reviewNotes,
      reviewedById: asset.reviewedById,
      reviewedBy: asset.reviewedBy
        ? {
            id: asset.reviewedBy.id,
            fullName: asset.reviewedBy.name,
            email: asset.reviewedBy.email,
          }
        : null,
      reviewedAt: asset.reviewedAt ? asset.reviewedAt.toISOString() : null,
      uploadedById: asset.uploadedById,
      uploadedBy: {
        id: asset.uploadedBy.id,
        fullName: asset.uploadedBy.name,
        email: asset.uploadedBy.email,
      },
      createdAt: asset.createdAt.toISOString(),
      updatedAt: asset.updatedAt.toISOString(),
    };
  }

  /**
   * Download asset file with tamper and existence checks (AUD-CERT-01 pattern)
   */
  async downloadAsset(
    userId: string,
    userRoles: RoleCode[],
    committeeCode: string,
    assetId: string,
  ): Promise<{ buffer: Buffer; fileName: string; mimeType: string }> {
    const { committee } = await this.workspacesService.validateCommitteeAccess(
      userId,
      userRoles,
      committeeCode,
    );

    const asset = await this.prisma.committeeAsset.findFirst({
      where: { id: assetId, committeeId: committee.id },
    });

    if (!asset) {
      throw new NotFoundException({
        code: ErrorCode.ASSET_NOT_FOUND,
        message: `Asset '${assetId}' not found in committee '${committeeCode}'`,
      });
    }

    if (!this.storageService.hasAssetFile(asset.storagePath)) {
      throw new ConflictException({
        code: ErrorCode.ASSET_FILE_UNAVAILABLE,
        message: 'The asset file is unavailable on storage',
      });
    }

    const buffer = await this.storageService.getAssetFile(asset.storagePath);
    const calculatedHash = createHash('sha256').update(buffer).digest('hex');

    if (calculatedHash !== asset.fileHash) {
      throw new ConflictException({
        code: ErrorCode.ASSET_INTEGRITY_MISMATCH,
        message: 'Asset file integrity check failed (SHA-256 hash mismatch)',
      });
    }

    return {
      buffer,
      fileName: asset.fileName,
      mimeType: asset.mimeType,
    };
  }

  /**
   * Review asset (Approve / Reject)
   * Restricted to CORE heads, SUBCORE, or Executive board.
   */
  async reviewAsset(
    userId: string,
    userRoles: RoleCode[],
    committeeCode: string,
    assetId: string,
    input: ReviewAssetInput,
    ip?: string,
  ): Promise<AssetResponse> {
    const { committee, isExecutive, activeRoleCode } =
      await this.workspacesService.validateCommitteeAccess(userId, userRoles, committeeCode);

    const isLeadOrExecutive = isExecutive || activeRoleCode === RoleCode.CORE;

    if (!isLeadOrExecutive) {
      throw new ForbiddenException({
        code: ErrorCode.ASSET_REVIEW_UNAUTHORIZED,
        message: 'Only committee heads or branch leadership can review assets',
      });
    }

    const asset = await this.prisma.committeeAsset.findFirst({
      where: { id: assetId, committeeId: committee.id },
      include: {
        committee: true,
        event: true,
        uploadedBy: { select: { id: true, name: true, email: true } },
      },
    });

    if (!asset) {
      throw new NotFoundException({
        code: ErrorCode.ASSET_NOT_FOUND,
        message: `Asset '${assetId}' not found in committee '${committeeCode}'`,
      });
    }

    const first = asset.status === AssetStatus.DRAFT;
    if (
      first
        ? activeRoleCode !== RoleCode.CORE &&
          !(await access(this.prisma, userId, committeeCode)).head
        : asset.status !== AssetStatus.UNDER_REVIEW || !isExecutive
    )
      throw new ForbiddenException('This review needs the current stage approver.');
    const updated = await this.prisma.$transaction(async (tx) => {
      const saved = await tx.committeeAsset.update({
        where: { id: assetId, status: asset.status },
        data: {
          status:
            first && input.status === AssetStatus.APPROVED
              ? AssetStatus.UNDER_REVIEW
              : input.status,
          reviewNotes: input.reviewNotes ?? null,
          reviewedById: userId,
          reviewedAt: new Date(),
        },
        include: {
          committee: true,
          event: true,
          uploadedBy: { select: { id: true, name: true, email: true } },
          reviewedBy: { select: { id: true, name: true, email: true } },
        },
      });

      await tx.auditLog.create({
        data: {
          action: 'asset.reviewed',
          targetType: 'asset',
          targetId: saved.id,
          actorId: userId,
          ip: ip ?? '127.0.0.1',
          beforeJson: {
            assetId: saved.id,
            status: asset.status,
          },
          afterJson: {
            assetId: saved.id,
            status: saved.status,
            reviewNotes: saved.reviewNotes,
            reviewedById: userId,
          },
        },
      });

      return saved;
    });

    return {
      id: updated.id,
      committeeId: updated.committeeId,
      committeeCode: updated.committee.code,
      eventId: updated.eventId,
      eventTitle: updated.event?.title ?? null,
      taskId: updated.taskId,
      title: updated.title,
      category: updated.category as AssetResponse['category'],
      fileName: updated.fileName,
      fileSizeBytes: updated.fileSizeBytes,
      mimeType: updated.mimeType,
      fileHash: updated.fileHash,
      status: updated.status as AssetResponse['status'],
      reviewNotes: updated.reviewNotes,
      reviewedById: updated.reviewedById,
      reviewedBy: updated.reviewedBy
        ? {
            id: updated.reviewedBy.id,
            fullName: updated.reviewedBy.name,
            email: updated.reviewedBy.email,
          }
        : null,
      reviewedAt: updated.reviewedAt ? updated.reviewedAt.toISOString() : null,
      uploadedById: updated.uploadedById,
      uploadedBy: {
        id: updated.uploadedBy.id,
        fullName: updated.uploadedBy.name,
        email: updated.uploadedBy.email,
      },
      createdAt: updated.createdAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString(),
    };
  }

  /**
   * Delete an asset
   */
  async deleteAsset(
    userId: string,
    userRoles: RoleCode[],
    committeeCode: string,
    assetId: string,
    ip?: string,
  ): Promise<{ success: boolean; assetId: string }> {
    const { committee, isExecutive, activeRoleCode } =
      await this.workspacesService.validateCommitteeAccess(userId, userRoles, committeeCode);

    const asset = await this.prisma.committeeAsset.findFirst({
      where: { id: assetId, committeeId: committee.id },
    });

    if (!asset) {
      throw new NotFoundException({
        code: ErrorCode.ASSET_NOT_FOUND,
        message: `Asset '${assetId}' not found in committee '${committeeCode}'`,
      });
    }

    const isUploader = asset.uploadedById === userId;
    const isLead = activeRoleCode === RoleCode.CORE;

    if (asset.status !== AssetStatus.DRAFT || (!isUploader && !isLead && !isExecutive)) {
      throw new ForbiddenException({
        code: ErrorCode.FORBIDDEN,
        message: 'Only the uploader, committee lead, or executive may delete this asset',
      });
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.committeeAsset.delete({
        where: { id: assetId, status: AssetStatus.DRAFT },
      });

      await tx.auditLog.create({
        data: {
          action: 'asset.deleted',
          targetType: 'asset',
          targetId: assetId,
          actorId: userId,
          ip: ip ?? '127.0.0.1',
          beforeJson: {
            assetId,
            committeeCode: committee.code,
            fileName: asset.fileName,
          },
        },
      });
    });

    // Compensating filesystem cleanup after database transaction commits
    try {
      await this.storageService.deleteAssetFile(asset.storagePath);
    } catch {
      // Ignore secondary storage deletion failure; reconciliation script will detect unreferenced file
    }

    return { success: true, assetId };
  }
}
