import { Module } from '@nestjs/common'
import { PassportModule } from '@nestjs/passport'
import { SessionSerializerUserBase } from '.'
import { AuthSessionsService } from './auth-sessions.service'

const passportModule = PassportModule.register({ session: true })

@Module({
  imports: [passportModule],
  providers: [SessionSerializerUserBase, AuthSessionsService],
  exports: [passportModule, AuthSessionsService],
})
export class AuthModule {}
