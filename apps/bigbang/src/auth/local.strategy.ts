import { getLogName } from '@app/helpers'
import { Injectable, Logger } from '@nestjs/common'
import { PassportStrategy } from '@nestjs/passport'
import { Strategy } from 'passport-local'

import { AuthService } from './auth.service'

@Injectable()
export class LocalStrategy extends PassportStrategy(Strategy) {
  constructor(private authService: AuthService) {
    super({ usernameField: 'email' })
  }

  private readonly logger = new Logger(LocalStrategy.name)

  async validate(email: string, password: string) {
    const userAndAuthCode = await this.authService.signinWithEmail({ email, password })
    this.logger.log({ method: 'validate', email, userId: userAndAuthCode.user.id }, getLogName())
    return userAndAuthCode.user
  }
}
