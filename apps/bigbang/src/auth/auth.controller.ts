import { Body, Controller, Post, Get, UseGuards, Req, Res, HttpCode, BadRequestException, Logger } from '@nestjs/common'
import { Response } from 'express'

import { RequestWithUser, Role, RoleAndOrgsGuard } from '@app/auth'
import { getLogName, logErrorMessage } from '@app/helpers'
import { AuthService } from './auth.service'
import { ForgotPasswordDto } from './dtos/forgot-password.dto'
import { ResetPasswordDto } from './dtos/reset-password.dto'
import { SignInUserWithEmailDto } from './dtos/sign-in-with-email.dto'
import { LocalAuthGuard } from './local-auth.guard'
import { GoogleAuthGuard } from './google-auth.guard'
import { EmailService } from '../email/email.service'
import { CreateFirstOrgUserDto } from '../users/dtos/create-user.dto'

@Controller('api/v1/auth')
export class AuthController {
  constructor(
    private authService: AuthService,
    private emailService: EmailService
  ) {}

  private readonly logger = new Logger(AuthController.name)

  @Get('/whoami')
  whoAmI(@Req() req: RequestWithUser) {
    return req.user
  }

  @UseGuards(RoleAndOrgsGuard(Role.User))
  @Get('/current-user')
  async findUserById(@Req() req: RequestWithUser) {
    const user = await this.authService.getCurrentUser(req.user)
    return user
  }

  @HttpCode(200)
  @Post('/signout')
  logOut(@Req() req: RequestWithUser, @Res() res: Response) {
    req.logOut((err: Error) => {
      if (err) {
        this.logger.error('Unable to logout', getLogName())
        this.logger.error(err)
        this.logger.error(err, getLogName())
        throw new BadRequestException('Unable to logout')
      }
      res.status(200).clearCookie('connect.sid', { path: '/' }).json({ status: 'Success' })
    })
  }

  @Post('/signup/email')
  async signupWithEmailAndPassword(@Body() body: CreateFirstOrgUserDto, @Req() req: RequestWithUser, @Res() res: Response) {
    const newUser = await this.authService.signupWithEmail(body)

    const emailPayload = {
      firstName: newUser.firstName,
      lastName: newUser.lastName,
      displayName: newUser.displayName,
      email: newUser.email,
      id: newUser.id,
      appName: process.env.APP_NAME,
      appSupportEmail: process.env.MAILER_SUPPORT_EMAIL,
    }
    await this.emailService.sendCreateOrgAndFirstUserMessage(emailPayload)
    return req.login(newUser, (err) => {
      if (err) {
        logErrorMessage(err, this.logger, getLogName(), emailPayload)
        throw new BadRequestException('Signed up the user and the organization but was not able to log in')
      }
      res.send(newUser)
    })
  }

  @HttpCode(200)
  @Post('/signin/email')
  async signinWithEmailAndPassword(@Body() body: SignInUserWithEmailDto) {
    const userAndAuthCode = await this.authService.signinWithEmail(body)
    const verificationCodeEmailPayload = {
      firstName: userAndAuthCode.user.firstName,
      lastName: userAndAuthCode.user.lastName,
      displayName: userAndAuthCode.user.displayName,
      email: userAndAuthCode.user.email,
      id: userAndAuthCode.user.id,
      authCode: userAndAuthCode.plainTextAuthCode,
      authCodeExpiresAt: userAndAuthCode.user.authCodeExpiresAt,
      appName: process.env.APP_NAME,
      appSupportEmail: process.env.MAILER_SUPPORT_EMAIL,
    }
    await this.emailService.sendVerificationCodeToUser(verificationCodeEmailPayload)
    return { status: 'Verification code sent' }
  }

  @HttpCode(200)
  @UseGuards(LocalAuthGuard)
  @Post('/verification')
  validateVerificationCode(@Req() req: RequestWithUser) {
    return req.user
  }

  @HttpCode(200)
  @Post('/password/forgot')
  public async sendForgotPasswordEmail(@Body() body: ForgotPasswordDto) {
    const { user, token, tokenExpiresAt } = await this.authService.createPasswordRecoveryToken(body)

    if (user) {
      const forgotPasswordEmailPayload = {
        firstName: user.firstName,
        lastName: user.lastName,
        displayName: user.displayName,
        email: user.email,
        id: user.id,
        resetPasswordToken: token,
        resetPasswordTokenExpiresAt: tokenExpiresAt,
        appName: process.env.APP_NAME,
        appSupportEmail: process.env.MAILER_SUPPORT_EMAIL,
      }
      await this.emailService.sendForgotPasswordMessage(forgotPasswordEmailPayload)
    }

    return { message: 'request to reset password received', tokenExpiresAt: tokenExpiresAt || null }
  }

  @Post('/password/reset')
  public async resetPassword(@Req() req: RequestWithUser, @Res() res: Response, @Body() body: ResetPasswordDto) {
    const user = await this.authService.resetPassword(body)
    const resetPasswordEmailPayload = {
      firstName: user.firstName,
      lastName: user.lastName,
      displayName: user.displayName,
      email: user.email,
      id: user.id,
      appName: process.env.APP_NAME,
      appSupportEmail: process.env.MAILER_SUPPORT_EMAIL,
    }
    await this.emailService.sendResetPasswordMessage(resetPasswordEmailPayload)
    return req.login(user, function (err) {
      if (err) {
        this.logger.error(err, getLogName())
        throw new BadRequestException('Password updated but was not able to log in')
      }
      res.send(user)
    })
  }

  @Get('/google')
  @UseGuards(GoogleAuthGuard)
  googleAuth() {
    // This route initiates the Google OAuth flow
    // The actual redirect is handled by Passport
  }

  @Get('/google/callback')
  @UseGuards(GoogleAuthGuard)
  googleAuthCallback(@Req() req: RequestWithUser, @Res() res: Response) {
    // This route handles the callback from Google OAuth
    const user = req.user

    // Log the user in using the session
    return req.login(user, (err) => {
      if (err) {
        logErrorMessage(err, this.logger, getLogName())
        throw new BadRequestException('Google authentication successful but was not able to log in')
      }

      this.logger.log({ userId: user.id, message: 'Google OAuth sign-in successful' }, getLogName())

      // Redirect to the frontend application
      res.redirect(`${process.env.NOVA_APP_UI_URL}/dashboard`)
    })
  }
}
