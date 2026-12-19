import { Module } from '@nestjs/common';
import { UsersController } from './users.controller.js';
import { UsersService } from './users.service.js';
import { UserRepository } from './user.repository.js';
import { DatabaseModule, LoggerModule, Role , User } from '@app/common';

@Module({
  imports: [
    DatabaseModule,
    DatabaseModule.forFeature([User,Role]),
    LoggerModule,
  ],
  controllers: [UsersController],
  providers: [UsersService, UserRepository],
  exports: [UsersService],
})
export class UsersModule {}
