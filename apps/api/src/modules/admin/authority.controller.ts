import {
  Controller,
  Param,
  ParseUUIDPipe,
  Get,
  Post,
  Body,
  BadRequestException,
} from '@nestjs/common';
import { CurrentUser, PermissionCode } from '@csi/shared';
import {
  Authenticated,
  NoStore,
  RequirePermission,
  ReqUser,
} from '../../common/decorators/index.js';
import { AuthorityService } from './authority.service.js';

@NoStore()
@Controller('admin')
export class AuthorityController {
  constructor(private service: AuthorityService) {}
  @Get('people/:id/access')
  @RequirePermission(PermissionCode.ROSTER_MANAGE)
  person(@ReqUser() actor: CurrentUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.person(actor, id);
  }

  @Post('people/:id/access')
  @RequirePermission(PermissionCode.ROSTER_MANAGE)
  changePerson(
    @ReqUser() actor: CurrentUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body('batch') batch: unknown,
    @Body('digest') digest: unknown,
  ) {
    if (digest !== undefined && typeof digest !== 'string')
      throw new BadRequestException('Preview first.');
    return this.service.batch(actor.id, batch, digest, { id, actor });
  }

  @Get('settings')
  @RequirePermission(PermissionCode.SETTINGS_EDIT)
  read() {
    return this.service.read();
  }
  @Post('settings/preview')
  @RequirePermission(PermissionCode.SETTINGS_EDIT)
  preview(@ReqUser() actor: CurrentUser, @Body() body: unknown) {
    return this.service.batch(actor.id, body);
  }
  @Post('settings/apply')
  @RequirePermission(PermissionCode.SETTINGS_EDIT)
  apply(
    @ReqUser() actor: CurrentUser,
    @Body('batch') batch: unknown,
    @Body('digest') digest: unknown,
  ) {
    if (typeof digest !== 'string') throw new BadRequestException('Preview first.');
    return this.service.batch(actor.id, batch, digest);
  }
  @Post('settings/transfer')
  @RequirePermission(PermissionCode.SETTINGS_EDIT)
  transfer(@ReqUser() actor: CurrentUser, @Body() body: unknown) {
    return this.service.transfer(actor.id, body, false);
  }
  @Post('emergency-handover')
  @Authenticated()
  emergency(@ReqUser() actor: CurrentUser, @Body() body: unknown) {
    return this.service.transfer(actor.id, body, true);
  }
}
