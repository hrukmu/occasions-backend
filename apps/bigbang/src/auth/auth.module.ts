import { Module } from '@nestjs/common'
import { PassportModule } from '@nestjs/passport'

import { SessionSerializerUserBase } from '@app/auth'
import { RedisModule } from '@app/redis'
import { UsersModule } from '../users/users.module'
import { OrganizationsModule } from '../organizations/organizations.module'
import { AuthService } from './auth.service'
import { AuthController } from './auth.controller'
import { LocalStrategy } from './local.strategy'
import { GoogleStrategy } from './google.strategy'
import { EmailModule } from '../email/email.module'

const passportModule = PassportModule.register({ session: true })

@Module({
  imports: [UsersModule, passportModule, RedisModule, EmailModule, OrganizationsModule],
  providers: [AuthService, LocalStrategy, GoogleStrategy, SessionSerializerUserBase],
  controllers: [AuthController],
  exports: [passportModule, AuthService],
})
export class AuthModule {}
