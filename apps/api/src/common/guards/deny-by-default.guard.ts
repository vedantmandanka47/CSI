import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PermissionCode, hasPermission, RoleCode } from '@csi/shared';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator.js';
import { PERMISSION_KEY } from '../decorators/require-permission.decorator.js';
import { IS_AUTHENTICATED_KEY } from '../decorators/authenticated.decorator.js';

@Injectable()
export class DenyByDefaultGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    const isAuthenticatedOnly = this.reflector.getAllAndOverride<boolean>(IS_AUTHENTICATED_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    const requiredPermission = this.reflector.getAllAndOverride<PermissionCode>(PERMISSION_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    // ARCH-05: Deny by default. If neither @Public, @Authenticated, nor @RequirePermission is present, reject immediately.
    if (!isAuthenticatedOnly && !requiredPermission) {
      throw new ForbiddenException({
        code: 'FORBIDDEN',
        message:
          'Access denied: Route is not explicitly configured with permissions or marked public',
      });
    }

    // In authenticated contexts, request.user will carry identity and roles
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user || !user.roles) {
      throw new UnauthorizedException({
        code: 'UNAUTHENTICATED',
        message: 'Authentication required for this operation',
      });
    }

    if ((user.applicant||request.recoveryOnly) && !this.reflector.get<boolean>('accountAccess', context.getClass())) {
      throw new ForbiddenException({
        code: 'MEMBERSHIP_REQUIRED',
        message: 'Membership approval required',
      });
    }

    const team = request.params?.committeeCode?.trim().toLowerCase();
    if (
      team &&
      (request.workspaceBlocks?.includes(team) ||
        (requiredPermission === PermissionCode.ASSETS_UPLOAD &&
          request.uploadBlocks?.includes(team)))
    ) {
      throw new ForbiddenException('Committee access is disabled.');
    }
    if (
      requiredPermission &&
      new Set<PermissionCode>([
        PermissionCode.SETTINGS_EDIT,
        PermissionCode.ROLE_GRANT_ADMIN,
        PermissionCode.DRIVE_TOGGLE,
      ]).has(requiredPermission) &&
      !user.roles.includes(RoleCode.PRESIDENT)
    ) {
      throw new ForbiddenException('Only the current President can manage settings.');
    }
    // If only authentication is required without specific permission checks
    if (isAuthenticatedOnly && !requiredPermission) {
      return true;
    }

    const roles: RoleCode[] = user.roles;
    if (
      requiredPermission &&
      !(user.permissions?.includes(requiredPermission) ?? hasPermission(roles, requiredPermission))
    ) {
      throw new ForbiddenException({
        code: 'FORBIDDEN',
        message: `Missing required permission: ${requiredPermission}`,
      });
    }

    return true;
  }
}
