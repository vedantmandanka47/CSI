import { z } from 'zod';
import { RoleCode } from './enums/role.enum.js';
import { PermissionCode } from './enums/permission.enum.js';
import { computeEffectivePermissions } from './permissions/permission-matrix.js';

export const appointmentRoles = [
  'vp',
  'treasurer',
  'faculty',
  'mentor',
  'core',
  'subcore',
] as const;
export const policyRoles = ['member', 'committee', ...appointmentRoles] as const;
export const editablePermissions = [
  'self.dashboard',
  'self.idcard',
  'event.register',
  'event.create',
  'event.edit',
  'attendance.take',
  'assets.upload',
  'venue.book',
  'export.data',
] as const;
const uuid = z.string().uuid();
const subject = z.union([uuid, z.enum(policyRoles)]);
const communications = z
  .object({ vpPublish: z.boolean(), email: z.boolean(), feed: z.boolean(), renewals: z.boolean() })
  .strict();
export const defaultCommunications = { vpPublish: true, email: true, feed: true, renewals: true };
const lifecycle = z
  .object({
    reminders: z.array(z.number().int().min(1).max(90)).min(1).max(10),
    attachmentMB: z.number().int().min(1).max(20),
    auditMonth: z.boolean(),
    backupHour: z.number().int().min(0).max(23),
  })
  .strict();
export const defaultLifecycle = {
  reminders: [10, 5, 1],
  attachmentMB: 10,
  auditMonth: true,
  backupHour: 2,
};
const certificates = z
  .object({ uploads: z.boolean(), delivery: z.boolean(), maxMB: z.number().int().min(1).max(8) })
  .strict();
const documents = z
  .object({ days: z.number().int().min(1).max(7), photos: z.boolean(), artwork: z.boolean() })
  .strict();
const achievements = z.object({ dashboard: z.boolean(), corrections: z.boolean() }).strict();
const attendance = z
  .object({
    guestPasses: z.boolean(),
    offlineSync: z.boolean(),
    imports: z.boolean(),
    exports: z.boolean(),
  })
  .strict();
export const defaultAttendance = {
  guestPasses: true,
  offlineSync: true,
  imports: true,
  exports: true,
};
const workRule = z
  .object({
    id: uuid,
    fileRequired: z.boolean(),
    guides: z.boolean(),
    templates: z.boolean(),
    reminders: z.boolean(),
    maxMB: z.number().int().min(1).max(10),
  })
  .strict();
export const accessPolicySchema = z
  .object({
    membership: z
      .object({ methods: z.enum(['both', 'cash', 'gpay']), invites: z.boolean() })
      .strict()
      .optional(),
    certificates: certificates.optional(),
    documents: documents.optional(),
    achievements: achievements.optional(),
    attendance: attendance.optional(),
    carryForward: z.boolean().optional(),
    communications: communications.optional(),
    lifecycle: lifecycle.optional(),
    work: z.array(workRule).max(200).optional(),
    rules: z
      .array(
        z.object({ subject, permission: z.enum(editablePermissions), allow: z.boolean() }).strict(),
      )
      .max(2000),
    uploadsOff: z.array(uuid).max(200),
    hiddenCommittees: z.array(uuid).max(200),
  })
  .strict();
export type AccessPolicy = z.infer<typeof accessPolicySchema>;
export const defaultAccess: AccessPolicy = { rules: [], uploadsOff: [], hiddenCommittees: [] };
export const changeSchema = z.discriminatedUnion('kind', [
  certificates.extend({ kind: z.literal('certificates') }),
  documents.extend({ kind: z.literal('documents') }),
  achievements.extend({ kind: z.literal('achievements') }),
  attendance.extend({ kind: z.literal('attendance') }),
  z.object({ kind: z.literal('finance'), carryForward: z.boolean() }).strict(),
  workRule.extend({ kind: z.literal('work') }),
  lifecycle.extend({ kind: z.literal('lifecycle') }),
  communications.extend({ kind: z.literal('communications') }),
  z
    .object({
      kind: z.literal('membership'),
      methods: z.enum(['both', 'cash', 'gpay']),
      invites: z.boolean(),
    })
    .strict(),
  z
    .object({
      kind: z.literal('appoint'),
      userId: uuid,
      role: z.enum(appointmentRoles),
      committeeId: uuid.optional(),
      start: z.string().datetime(),
      end: z.string().datetime(),
    })
    .strict(),
  z.object({ kind: z.literal('end'), id: uuid }).strict(),
  z
    .object({
      kind: z.literal('rule'),
      subject,
      permission: z.enum(editablePermissions),
      value: z.enum(['allow', 'deny', 'inherit']),
    })
    .strict(),
  z
    .object({
      kind: z.literal('committee'),
      code: z
        .string()
        .trim()
        .regex(/^[a-z][a-z0-9_-]{1,49}$/),
      name: z.string().trim().min(2).max(100),
      description: z.string().trim().max(500),
    })
    .strict(),
  z
    .object({
      kind: z.literal('toggle'),
      id: uuid,
      setting: z.enum(['uploadsOff', 'hiddenCommittees']),
      disabled: z.boolean(),
    })
    .strict(),
  z.object({ kind: z.literal('restore'), version: z.number().int().nonnegative() }).strict(),
]);
export type AccessChange = z.infer<typeof changeSchema>;
export const accessBatchSchema = z
  .object({
    version: z.number().int().nonnegative(),
    reason: z.string().trim().min(3).max(300),
    changes: z.array(changeSchema).min(1).max(100),
  })
  .strict();
export const transferSchema = z
  .object({ userId: uuid, end: z.string().datetime(), reason: z.string().trim().min(5).max(300) })
  .strict();

export function effectiveAccess(roles: RoleCode[], id: string, policy: AccessPolicy) {
  const permissions = computeEffectivePermissions(roles);
  if (!roles.length || roles.includes(RoleCode.PRESIDENT)) return [...permissions];
  for (const permission of editablePermissions) {
    const rules = policy.rules.filter((r) => r.permission === permission);
    const personal = rules.find((r) => r.subject === id);
    const inherited = rules.filter((r) => roles.includes(r.subject as RoleCode));
    if (!personal && !inherited.length) continue;
    const grant = personal?.allow ?? inherited.every((r) => r.allow);
    if (grant) permissions.add(permission as PermissionCode);
    else permissions.delete(permission as PermissionCode);
  }
  return [...permissions];
}
