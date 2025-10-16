import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'

import { UsersController } from './users.controller'
import { UsersService } from './users.service'
import { User } from './user.entity'
import { OrganizationsModule } from '../organizations/organizations.module'
import { RedisModule } from '@app/redis'
import { EmailModule } from '../email/email.module'
import { AuthSessionsService } from '@app/auth'

@Module({
  imports: [TypeOrmModule.forFeature([User]), OrganizationsModule, RedisModule, EmailModule],
  controllers: [UsersController],
  providers: [UsersService, AuthSessionsService],
  exports: [UsersService],
})
export class UsersModule {}
