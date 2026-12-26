import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../infra/prisma/prisma.service.js';
import { WorkspacesService } from './workspaces.service.js';
import { normalizePagination } from '../../common/utils/pagination.util.js';
import {
  RoleCode,
  ErrorCode,
  CreateTaskInput,
  UpdateTaskInput,
  TaskResponse,
  TaskListResponse,
} from '@csi/shared';

@Injectable()
export class TasksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly workspacesService: WorkspacesService,
  ) {}

  /**
   * Validate that the assigned user is an active member of this committee or an executive
   */
  private async validateAssignee(committeeId: string, assignedToId: string): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { id: assignedToId },
      include: {
        roleAssignments: {
          include: { role: true },
        },
      },
    });

    if (
      !user ||
      user.applicant ||
      (user.membershipExpiresAt && user.membershipExpiresAt <= new Date()) ||
      user.status !== 'active'
    ) {
      throw new BadRequestException({
        code: ErrorCode.TASK_ASSIGNMENT_INVALID,
        message: 'Assigned user does not exist or is not active',
      });
    }

    const now = new Date();
    const hasExecutive = user.roleAssignments.some(
      (ra) =>
        ra.termStart <= now &&
        (!ra.termEnd || ra.termEnd >= now) &&
        ([RoleCode.PRESIDENT, RoleCode.VP] as string[]).includes(ra.role.code),
    );

    if (hasExecutive) return;

    const hasCommitteeAssignment = user.roleAssignments.some(
      (ra) =>
        ra.committeeId === committeeId &&
        ra.termStart <= now &&
        (!ra.termEnd || ra.termEnd >= now) &&
        ([RoleCode.CORE, RoleCode.SUBCORE, RoleCode.COMMITTEE] as string[]).includes(ra.role.code),
    );

    if (!hasCommitteeAssignment) {
      throw new BadRequestException({
        code: ErrorCode.TASK_ASSIGNMENT_INVALID,
        message: 'Assigned user is not an active member of this committee',
      });
    }
  }

  /**
   * Create a new task within a committee workspace
   */
  async createTask(
    userId: string,
    userRoles: RoleCode[],
    committeeCode: string,
    input: CreateTaskInput,
    ip?: string,
  ): Promise<TaskResponse> {
    const { committee } = await this.workspacesService.validateCommitteeAccess(
      userId,
      userRoles,
      committeeCode,
    );

    if (!userRoles.some((role) => role === RoleCode.PRESIDENT || role === RoleCode.VP))
      throw new ForbiddenException('Only the President or VP can assign tasks.');
    if (input.status !== 'todo') throw new BadRequestException('New tasks start in To do.');
    if (input.assignedToId) {
      await this.validateAssignee(committee.id, input.assignedToId);
    }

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

    const task = await this.prisma.$transaction(async (tx) => {
      if (input.eventId) {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(74281903)`;
        if (!(await tx.event.count({ where: { id: input.eventId, filesClosed: false } })))
          throw new NotFoundException('Event is closed.');
      }
      const created = await tx.task.create({
        data: {
          committeeId: committee.id,
          eventId: input.eventId ?? null,
          title: input.title,
          description: input.description ?? null,
          official: input.official ?? false,
          status: input.status,
          priority: input.priority,
          dueDate: input.dueDate ? new Date(input.dueDate) : null,
          assignedToId: input.assignedToId ?? null,
          createdById: userId,
        },
        include: {
          committee: true,
          event: true,
          assignedTo: { select: { id: true, name: true, email: true } },
          createdBy: { select: { id: true, name: true, email: true } },
        },
      });

      // Record audit log atomically
      await tx.auditLog.create({
        data: {
          action: 'task.created',
          targetType: 'task',
          targetId: created.id,
          actorId: userId,
          ip: ip ?? '127.0.0.1',
          afterJson: {
            taskId: created.id,
            committeeCode: committee.code,
            title: created.title,
            status: created.status,
            priority: created.priority,
            assignedToId: created.assignedToId,
          },
        },
      });

      return created;
    });

    return {
      id: task.id,
      committeeId: task.committeeId,
      committeeCode: task.committee.code,
      eventId: task.eventId,
      eventTitle: task.event?.title ?? null,
      title: task.title,
      description: task.description,
      official: task.official,
      status: task.status as TaskResponse['status'],
      priority: task.priority as TaskResponse['priority'],
      dueDate: task.dueDate ? task.dueDate.toISOString() : null,
      assignedToId: task.assignedToId,
      assignedTo: task.assignedTo
        ? {
            id: task.assignedTo.id,
            fullName: task.assignedTo.name,
            email: task.assignedTo.email,
          }
        : null,
      createdById: task.createdById,
      createdBy: {
        id: task.createdBy.id,
        fullName: task.createdBy.name,
        email: task.createdBy.email,
      },
      createdAt: task.createdAt.toISOString(),
      updatedAt: task.updatedAt.toISOString(),
    };
  }

  /**
   * Retrieve tasks for a committee workspace with bounded pagination
   */
  async getTasks(
    userId: string,
    userRoles: RoleCode[],
    committeeCode: string,
    filters?: {
      status?: string;
      priority?: string;
      assignedToId?: string;
      eventId?: string;
      page?: number | string;
      limit?: number | string;
    },
  ): Promise<TaskListResponse> {
    const { committee } = await this.workspacesService.validateCommitteeAccess(
      userId,
      userRoles,
      committeeCode,
    );

    const where: {
      committeeId: string;
      status?: string;
      priority?: string;
      assignedToId?: string;
      eventId?: string;
    } = {
      committeeId: committee.id,
    };

    if (filters?.status) where.status = filters.status;
    if (filters?.priority) where.priority = filters.priority;
    if (filters?.assignedToId) where.assignedToId = filters.assignedToId;
    if (filters?.eventId) where.eventId = filters.eventId;

    const { skip, take } = normalizePagination(filters?.page, filters?.limit);

    const [tasks, totalCount] = await Promise.all([
      this.prisma.task.findMany({
        where,
        include: {
          committee: true,
          event: true,
          assignedTo: { select: { id: true, name: true, email: true } },
          createdBy: { select: { id: true, name: true, email: true } },
        },
        orderBy: [{ priority: 'desc' }, { createdAt: 'desc' }],
        skip,
        take,
      }),
      typeof this.prisma.task.count === 'function'
        ? this.prisma.task.count({ where })
        : Promise.resolve(undefined),
    ]);

    return {
      tasks: tasks.map((t) => ({
        id: t.id,
        committeeId: t.committeeId,
        committeeCode: t.committee.code,
        eventId: t.eventId,
        eventTitle: t.event?.title ?? null,
        title: t.title,
        description: t.description,
        official: t.official,
        status: t.status as TaskResponse['status'],
        priority: t.priority as TaskResponse['priority'],
        dueDate: t.dueDate ? t.dueDate.toISOString() : null,
        assignedToId: t.assignedToId,
        assignedTo: t.assignedTo
          ? {
              id: t.assignedTo.id,
              fullName: t.assignedTo.name,
              email: t.assignedTo.email,
            }
          : null,
        createdById: t.createdById,
        createdBy: {
          id: t.createdBy.id,
          fullName: t.createdBy.name,
          email: t.createdBy.email,
        },
        createdAt: t.createdAt.toISOString(),
        updatedAt: t.updatedAt.toISOString(),
      })),
      total: totalCount ?? tasks.length,
    };
  }

  /**
   * Get single task by ID
   */
  async getTaskById(
    userId: string,
    userRoles: RoleCode[],
    committeeCode: string,
    taskId: string,
  ): Promise<TaskResponse> {
    const { committee } = await this.workspacesService.validateCommitteeAccess(
      userId,
      userRoles,
      committeeCode,
    );

    const task = await this.prisma.task.findFirst({
      where: {
        id: taskId,
        committeeId: committee.id,
      },
      include: {
        committee: true,
        event: true,
        assignedTo: { select: { id: true, name: true, email: true } },
        createdBy: { select: { id: true, name: true, email: true } },
      },
    });

    if (!task) {
      throw new NotFoundException({
        code: ErrorCode.TASK_NOT_FOUND,
        message: `Task '${taskId}' not found in committee '${committeeCode}'`,
      });
    }

    return {
      id: task.id,
      committeeId: task.committeeId,
      committeeCode: task.committee.code,
      eventId: task.eventId,
      eventTitle: task.event?.title ?? null,
      title: task.title,
      description: task.description,
      official: task.official,
      status: task.status as TaskResponse['status'],
      priority: task.priority as TaskResponse['priority'],
      dueDate: task.dueDate ? task.dueDate.toISOString() : null,
      assignedToId: task.assignedToId,
      assignedTo: task.assignedTo
        ? {
            id: task.assignedTo.id,
            fullName: task.assignedTo.name,
            email: task.assignedTo.email,
          }
        : null,
      createdById: task.createdById,
      createdBy: {
        id: task.createdBy.id,
        fullName: task.createdBy.name,
        email: task.createdBy.email,
      },
      createdAt: task.createdAt.toISOString(),
      updatedAt: task.updatedAt.toISOString(),
    };
  }

  /**
   * Update an existing task
   */
  async updateTask(
    userId: string,
    userRoles: RoleCode[],
    committeeCode: string,
    taskId: string,
    input: UpdateTaskInput,
    ip?: string,
  ): Promise<TaskResponse> {
    const { committee, isExecutive, activeRoleCode } =
      await this.workspacesService.validateCommitteeAccess(userId, userRoles, committeeCode);

    const existing = await this.prisma.task.findFirst({
      where: { id: taskId, committeeId: committee.id },
    });

    if (!existing) {
      throw new NotFoundException({
        code: ErrorCode.TASK_NOT_FOUND,
        message: `Task '${taskId}' not found in committee '${committeeCode}'`,
      });
    }

    const own = existing.assignedToId === userId;
    const reopen =
      existing.status === 'completed' &&
      ['todo', 'in_progress'].includes(input.status ?? '') &&
      (isExecutive || activeRoleCode === RoleCode.CORE);
    if (!isExecutive && (Object.keys(input).some((k) => k !== 'status') || (!own && !reopen)))
      throw new ForbiddenException();
    if (existing.official && existing.status === 'review')
      throw new ForbiddenException('Finish the pending review first.');
    if (
      input.status &&
      !reopen &&
      (existing.status === 'completed' ||
        (input.status === 'completed' && (!own || existing.official)) ||
        (input.status === 'cancelled' && !isExecutive) ||
        input.status === 'review' ||
        (existing.status === 'cancelled' && !isExecutive))
    )
      throw new ForbiddenException();
    if (input.assignedToId !== undefined && input.assignedToId !== null) {
      await this.validateAssignee(committee.id, input.assignedToId);
    }

    if (input.eventId !== undefined && input.eventId !== null) {
      const event = await this.prisma.event.findUnique({
        where: { id: input.eventId },
      });
      if (!event) {
        throw new NotFoundException({
          code: ErrorCode.EVENT_NOT_FOUND,
          message: `Event '${input.eventId}' not found`,
        });
      }
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      if (input.eventId !== undefined && input.eventId !== existing.eventId) {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(74281903)`;
        const ids = [existing.eventId, input.eventId].filter((id): id is string => !!id);
        if (await tx.event.count({ where: { id: { in: ids }, filesClosed: true } }))
          throw new BadRequestException('Cannot move work into or out of a closed event.');
      }
      const saved = await tx.task.update({
        where: { id: taskId, updatedAt: existing.updatedAt },
        data: {
          title: input.title !== undefined ? input.title : existing.title,
          description: input.description !== undefined ? input.description : existing.description,
          status: input.status !== undefined ? input.status : existing.status,
          priority: input.priority !== undefined ? input.priority : existing.priority,
          dueDate:
            input.dueDate !== undefined
              ? input.dueDate
                ? new Date(input.dueDate)
                : null
              : existing.dueDate,
          assignedToId:
            input.assignedToId !== undefined ? input.assignedToId : existing.assignedToId,
          eventId: input.eventId !== undefined ? input.eventId : existing.eventId,
        },
        include: {
          committee: true,
          event: true,
          assignedTo: { select: { id: true, name: true, email: true } },
          createdBy: { select: { id: true, name: true, email: true } },
        },
      });

      await tx.auditLog.create({
        data: {
          action: 'task.updated',
          targetType: 'task',
          targetId: saved.id,
          actorId: userId,
          ip: ip ?? '127.0.0.1',
          beforeJson: {
            title: existing.title,
            status: existing.status,
            priority: existing.priority,
            assignedToId: existing.assignedToId,
          },
          afterJson: {
            title: saved.title,
            status: saved.status,
            priority: saved.priority,
            assignedToId: saved.assignedToId,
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
      title: updated.title,
      description: updated.description,
      official: updated.official,
      status: updated.status as TaskResponse['status'],
      priority: updated.priority as TaskResponse['priority'],
      dueDate: updated.dueDate ? updated.dueDate.toISOString() : null,
      assignedToId: updated.assignedToId,
      assignedTo: updated.assignedTo
        ? {
            id: updated.assignedTo.id,
            fullName: updated.assignedTo.name,
            email: updated.assignedTo.email,
          }
        : null,
      createdById: updated.createdById,
      createdBy: {
        id: updated.createdBy.id,
        fullName: updated.createdBy.name,
        email: updated.createdBy.email,
      },
      createdAt: updated.createdAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString(),
    };
  }

  /**
   * Delete a task
   */
  async deleteTask(
    userId: string,
    userRoles: RoleCode[],
    committeeCode: string,
    taskId: string,
    ip?: string,
  ): Promise<{ success: boolean; taskId: string }> {
    const { committee, isExecutive } = await this.workspacesService.validateCommitteeAccess(
      userId,
      userRoles,
      committeeCode,
    );

    const existing = await this.prisma.task.findFirst({
      where: { id: taskId, committeeId: committee.id },
    });

    if (!existing) {
      throw new NotFoundException({
        code: ErrorCode.TASK_NOT_FOUND,
        message: `Task '${taskId}' not found in committee '${committeeCode}'`,
      });
    }

    if (!isExecutive) {
      throw new ForbiddenException({
        code: ErrorCode.FORBIDDEN,
        message: 'Only the President or VP may delete tasks',
      });
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.task.delete({
        where: { id: taskId, versions: { none: {} }, comments: { none: {} } },
      });

      await tx.auditLog.create({
        data: {
          action: 'task.deleted',
          targetType: 'task',
          targetId: taskId,
          actorId: userId,
          ip: ip ?? '127.0.0.1',
          beforeJson: {
            taskId,
            committeeCode: committee.code,
            title: existing.title,
          },
        },
      });
    });

    return { success: true, taskId };
  }
}
