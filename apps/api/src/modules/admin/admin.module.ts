import { TeamController } from '../team/team.controller.js';
import { FinanceController } from './finance.js';
import { MembershipController } from './membership.controller.js';
import { MembershipService } from './membership.service.js';
import { AuthorityService } from './authority.service.js';
import { AuthorityController } from './authority.controller.js';
import { Module } from '@nestjs/common';
import { DrivesController } from './drives/drives.controller.js';
import { MembersController } from './members/members.controller.js';
import { DriveWindowsService } from './drives/drive-windows.service.js';
import { MemberAdminService } from './members/member-admin.service.js';
import { PrismaModule } from '../../infra/prisma/prisma.module.js';

@Module({
  imports: [PrismaModule],
  controllers: [
    TeamController,
    FinanceController,
    MembershipController,
    AuthorityController,
    DrivesController,
    MembersController,
  ],
  providers: [MembershipService, AuthorityService, DriveWindowsService, MemberAdminService],
  exports: [DriveWindowsService, MemberAdminService],
})
export class AdminModule {}
