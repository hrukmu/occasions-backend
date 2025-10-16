import { ExecutionContext, Injectable } from '@nestjs/common'
import { AuthGuard } from '@nestjs/passport'
import { AuthService } from './auth.service'
import { AuthCodeVerificationDto } from './dtos/auth-code-verification.dto'
import { UsersService } from '../users/users.service'

@Injectable()
export class LocalAuthGuard extends AuthGuard('local') {
  constructor(
    private authService: AuthService,
    private usersService: UsersService
  ) {
    super()
  }
  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest()
    const { body } = request
    const payload: AuthCodeVerificationDto = {
      authCode: body.authCode,
      email: body.email,
    }
    const verifyUser = await this.authService.validateVerificationCode(payload)
    if (!verifyUser) {
      return false
    }
    await super.canActivate(context)
    await super.logIn(request)

    await this.usersService.setAuthCodeNull(verifyUser)
    return true
  }
}
