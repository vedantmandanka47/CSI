import { Controller, SetMetadata, Get, Post, Param, Body, ParseUUIDPipe } from '@nestjs/common';
import { CurrentUser, PermissionCode } from '@csi/shared';
import {
  Authenticated,
  NoStore,
  ReqUser,
  RequirePermission,
} from '../../common/decorators/index.js';
import { MembershipService } from './membership.service.js';

@Controller('membership')
@Authenticated()
@NoStore()
@SetMetadata('accountAccess', true)
export class MembershipController {
  constructor(private service: MembershipService) {}
  @Get('mine') mine(@ReqUser() user: CurrentUser) {
    return this.service.mine(user.id);
  }
  @Post('apply') apply(@ReqUser() user: CurrentUser, @Body() body: unknown) {
    return this.service.apply(user.id, body);
  }
  @Post('renew') renew(@ReqUser() user: CurrentUser, @Body() body: unknown) {
    return this.service.apply(user.id, body, true);
  }
  @Get('ledger') ledger(@ReqUser() user: CurrentUser) {
    return this.service.ledger(user.id);
  }
  @Post('terms')
  @RequirePermission(PermissionCode.SETTINGS_EDIT)
  terms(@ReqUser() user: CurrentUser, @Body() body: unknown) {
    return this.service.terms(user.id, body);
  }
  @Post(':id/action') action(
    @ReqUser() user: CurrentUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: unknown,
  ) {
    return this.service.action(user.id, id, body);
  }
}
