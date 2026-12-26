import { PresidentAccountsController } from './president-accounts.controller.js';
import { Module } from '@nestjs/common';
import { UsersService } from './users.service.js';
import { UsersController } from './users.controller.js';
import { PrismaModule } from '../../infra/prisma/prisma.module.js';

@Module({
  imports: [PrismaModule],
  controllers: [PresidentAccountsController, UsersController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}

