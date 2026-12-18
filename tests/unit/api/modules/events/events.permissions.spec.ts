import { type ExecutionContext, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RoleCode } from '@csi/shared';
import { DenyByDefaultGuard } from '../../../../../apps/api/src/common/guards/deny-by-default.guard.js';
import { EventsController } from '../../../../../apps/api/src/modules/events/events.controller.js';

describe('Event registration permissions', () => {
  const guard = new DenyByDefaultGuard(new Reflector());

  function allowed(handler: keyof EventsController, role?: RoleCode) {
    const user = role ? { roles: [role] } : undefined;
    return guard.canActivate({
      getClass: () => EventsController,
      getHandler: () => EventsController.prototype[handler],
      switchToHttp: () => ({ getRequest: () => ({ user }) }),
    } as unknown as ExecutionContext);
  }

  it.each(['registerMember', 'cancelRegistration'] as const)('guards %s with event registration permission', (method) => {
    expect(allowed(method, RoleCode.MEMBER)).toBe(true);
    expect(() => allowed(method, RoleCode.EVENT_GUEST)).toThrow(ForbiddenException);
    expect(() => allowed(method)).toThrow(UnauthorizedException);
  });

  it('keeps guest registration public', () => {
    expect(allowed('registerGuest')).toBe(true);
  });
});
