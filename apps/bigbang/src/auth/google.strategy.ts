import { Injectable, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { PassportStrategy } from '@nestjs/passport'
import { Strategy, VerifyCallback } from 'passport-google-oauth20'

import { getLogName } from '@app/helpers'
import { AuthService } from './auth.service'

@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, 'google') {
  constructor(
    private authService: AuthService,
    private configService: ConfigService
  ) {
    super({
      clientID: configService.get('GOOGLE_CLIENT_ID'),
      clientSecret: configService.get('GOOGLE_CLIENT_SECRET'),
      callbackURL: configService.get('GOOGLE_CALLBACK_URL'),
      scope: ['email', 'profile'],
    })
  }

  private readonly logger = new Logger(GoogleStrategy.name)

  async validate(accessToken: string, refreshToken: string, profile: any, done: VerifyCallback): Promise<any> {
    const { id, name, emails, photos } = profile
    const user = {
      googleId: id,
      email: emails[0].value,
      firstName: name.givenName,
      lastName: name.familyName,
      displayName: name.givenName + ' ' + name.familyName,
      picture: photos[0].value,
      accessToken,
    }

    this.logger.log({ method: 'validate', googleId: id, email: user.email }, getLogName())

    try {
      const validatedUser = await this.authService.signinWithGoogle(user)
      return done(null, validatedUser)
    } catch (error) {
      this.logger.error({ error: error.message, googleId: id }, getLogName())
      return done(error, null)
    }
  }
}
