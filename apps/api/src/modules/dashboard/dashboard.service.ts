import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../infra/prisma/prisma.service.js';
import {
  buildActiveRoleAssignmentWhere,
  extractActiveRoleCodes,
} from '../../common/utils/role-tenure.util.js';
import {
  CertificateStatus,
  RegistrationStatus,
  MemberDashboardData,
  ErrorCode,
  DashboardActivityItem,
  DashboardUpcomingEvent,
  DashboardPastRegistration,
} from '@csi/shared';

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Retrieve the authenticated member's self-service dashboard data.
   */
  async getMemberDashboard(userId: string): Promise<MemberDashboardData> {
    const now = new Date();
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        roleAssignments: {
          where: buildActiveRoleAssignmentWhere(now),
          include: { role: true },
        },
      },
    });

    if (!user) {
      throw new NotFoundException({
        code: ErrorCode.NOT_FOUND,
        message: 'Member record not found.',
      });
    }

    // Term validity
    const validUntil = new Date(user.membershipExpiresAt ?? user.createdAt);
    if(!user.membershipExpiresAt) validUntil.setFullYear(validUntil.getFullYear() + 1);

    const roles = extractActiveRoleCodes(user.roleAssignments, now, {
      ensureMember: true,
    });

    // 1. Fetch member event registrations
    const registrations = await this.prisma.registration.findMany({
      where: { userId, status: { not: RegistrationStatus.CANCELLED } },
      include: {
        event: {
          include: { venue: true },
        },
      },
      orderBy: { event: { startsAt: 'desc' } },
    });

    // 2. Fetch member attendance records
    const attendanceRecords = await this.prisma.attendanceRecord.findMany({
      where: {
        subjectId: userId,
        subjectType: 'member',
        status: 'verified',
      },
      include: {
        event: true,
        session: true,
      },
      orderBy: { verifiedAt: 'desc' },
    });

    const certificates = await this.prisma.certificate.count({
      where: {
        OR: [{ recipientId: userId }, { recipientEmail: user.email.toLowerCase() }],
        status: CertificateStatus.GENERATED,
      },
    });
    const attendedEventIds = new Set(attendanceRecords.map((ar) => ar.eventId));

    const upcomingEvents: DashboardUpcomingEvent[] = [];
    const pastRegistrations: DashboardPastRegistration[] = [];
    const activityItems: DashboardActivityItem[] = [];

    // Categorize registrations
    for (const reg of registrations) {
      const isPast = reg.event.endsAt <= now;
      const waitlisted = reg.status === RegistrationStatus.WAITLISTED;

      if (!isPast) {
        upcomingEvents.push({
          registration_id: reg.id,
          event_id: reg.eventId,
          slug: reg.event.slug,
          title: reg.event.title,
          category: reg.event.category,
          starts_at: reg.event.startsAt.toISOString(),
          ends_at: reg.event.endsAt.toISOString(),
          venue_name: reg.event.venue?.name ?? null,
          status: reg.status,
        });
      } else if (!waitlisted) {
        const wasAttended = attendedEventIds.has(reg.eventId) || reg.status === 'attended';
        pastRegistrations.push({
          registration_id: reg.id,
          event_id: reg.eventId,
          slug: reg.event.slug,
          title: reg.event.title,
          starts_at: reg.event.startsAt.toISOString(),
          registered_at: reg.registeredAt.toISOString(),
          attendance_status: wasAttended ? 'attended' : 'absent',
        });
      }

      // Add registration to activity timeline
      activityItems.push({
        id: `reg-${reg.id}`,
        type: 'registration',
        title: `${waitlisted ? 'Waitlisted' : 'Registered'} for ${reg.event.title}`,
        description: waitlisted ? 'Awaiting a seat' : 'Registration confirmed',
        timestamp: reg.registeredAt.toISOString(),
      });
    }

    // Add attendance check-ins to activity timeline
    for (const ar of attendanceRecords) {
      activityItems.push({
        id: `att-${ar.id}`,
        type: 'attendance',
        title: `Checked in at ${ar.event.title}`,
        description: `Verified attendance via ${ar.method.toUpperCase()} for "${ar.session.name}"`,
        timestamp: ar.verifiedAt.toISOString(),
      });
    }

    // Add account membership creation
    activityItems.push({
      id: `mem-${user.id}`,
      type: 'membership',
      title: 'Joined CSI GCET Student Branch',
      description: 'Official student branch membership initialized',
      timestamp: user.createdAt.toISOString(),
    });

    // Sort timeline descending
    activityItems.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    // Calculate verified statistics
    const totalRegistered = registrations.length;
    const totalAttended = attendedEventIds.size;
    // Walk-in attendance counts toward activity but has no matching registration.
    const attendedRegistrations = registrations.filter((reg) =>
      attendedEventIds.has(reg.eventId) || reg.status === RegistrationStatus.ATTENDED,
    ).length;
    const attendancePercentage =
      totalRegistered > 0 ? Math.round((attendedRegistrations / totalRegistered) * 100) : 0;

    return {
      profile: {
        id: user.id,
        name: user.name,
        enrollment_no: user.enrollmentNo,
        email: user.email,
        branch: user.branch,
        year: user.year,
        status: user.status,
        roles,
        valid_until: validUntil.toISOString(),
      },
      statistics: {
        total_registered_events: totalRegistered,
        attended_events_count: totalAttended,
        attendance_percentage: attendancePercentage,
        certificates_count: certificates,
      },
      upcoming_events: upcomingEvents.reverse(),
      past_registrations: pastRegistrations,
      recent_activity: activityItems.slice(0, 10),
    };
  }
}

