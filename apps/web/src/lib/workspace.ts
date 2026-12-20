import { RoleCode, type CommitteeWorkspaceDetails } from '@csi/shared';
export function workspaceRights(
  access: Pick<CommitteeWorkspaceDetails['currentUserAccess'], 'isExecutive' | 'roleCode'>,
  userId: string,
) {
  const lead = access.isExecutive || access.roleCode === RoleCode.CORE;
  return {
    head: access.roleCode === RoleCode.CORE,
    lead: access.isExecutive,
    userId,
    upload: true,
    canReview: lead,
    canDelete: (creatorId: string) => lead || creatorId === userId,
  };
}
export type WorkspaceRights = ReturnType<typeof workspaceRights>;
export function options(values: string[]) {
  return values.map((value) => ({ value, label: value.replaceAll('_', ' ') }));
}
