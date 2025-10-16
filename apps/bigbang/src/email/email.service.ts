import { Injectable, InternalServerErrorException, Logger } from '@nestjs/common'
import { ISendMailOptions, MailerService } from '@nestjs-modules/mailer'
import { getLogName, logErrorMessage } from '@app/helpers'
import { ForgotPasswordEmailDto } from './interfaces/forgotPassword.interface'
import { ResetPasswordEmailDto } from './interfaces/resetPassword.interface'
import { SendVerificationCodeDto } from './interfaces/sendVerificationCode.interface'
import { OrganizationCreateEmailDto } from './interfaces/organizationCreate.interface'
import { UserCreateEmailDto } from './interfaces/userCreate.interface.dto'
import { UserInviteEmailDto } from './interfaces/userInvite.interface'

@Injectable()
export class EmailService {
  private readonly logger = new Logger()

  constructor(private mailerService: MailerService) {}

  private buildFromHeader(appName: string, appSupportEmail: string) {
    return `"${appName}" <${appSupportEmail}>`
  }

  async handleSendMail(sendMailOptions: ISendMailOptions) {
    try {
      const sentMessageInfo = await this.mailerService.sendMail(sendMailOptions)
      return sentMessageInfo
    } catch (e) {
      logErrorMessage(e, this.logger, getLogName(), sendMailOptions)
      throw new InternalServerErrorException('Error sending email')
    }
  }

  async sendForgotPasswordMessage(payload: ForgotPasswordEmailDto) {
    const { firstName, lastName, displayName, email, appName, appSupportEmail, resetPasswordToken } = payload
    const link = `${process.env.NOVA_APP_UI_URL}/auth/reset-password?token=${resetPasswordToken}`
    const from = this.buildFromHeader(appName, appSupportEmail)

    const sentMessageInfo = await this.handleSendMail({
      to: email,
      from,
      subject: `${appName} reset password`,
      template: 'forgotPassword',
      context: {
        firstName,
        lastName,
        displayName,
        email,
        link,
        appName,
        appSupportEmail,
      },
    })
    this.logger.log({ firstName, lastName, displayName, email, sentMessageInfo, appName, appSupportEmail }, getLogName())
    return sentMessageInfo
  }

  async sendResetPasswordMessage(payload: ResetPasswordEmailDto) {
    const { firstName, lastName, displayName, email, appName, appSupportEmail } = payload
    const link = process.env.NOVA_APP_UI_URL
    const from = this.buildFromHeader(appName, appSupportEmail)
    const sentMessageInfo = await this.handleSendMail({
      to: email,
      from,
      subject: `${appName} reset password`,
      template: 'resetPassword',
      context: {
        firstName,
        lastName,
        displayName,
        email,
        link,
        appName,
        appSupportEmail,
      },
    })
    this.logger.log({ firstName, lastName, displayName, email, sentMessageInfo, appName, appSupportEmail }, getLogName())
    return sentMessageInfo
  }

  async sendVerificationCodeToUser(payload: SendVerificationCodeDto) {
    const { firstName, lastName, displayName, email, authCode, appName, appSupportEmail } = payload
    const link = null
    const from = this.buildFromHeader(appName, appSupportEmail)
    const sentMessageInfo = await this.handleSendMail({
      to: email,
      from,
      subject: `${appName} verification code`,
      template: 'verificationcode',
      context: {
        firstName,
        lastName,
        displayName,
        email,
        authCode,
        link,
        appName,
        appSupportEmail,
      },
    })
    this.logger.log({ firstName, lastName, displayName, email, sentMessageInfo, appName, appSupportEmail }, getLogName())
    return sentMessageInfo
  }

  async sendCreateOrgAndFirstUserMessage(payload: OrganizationCreateEmailDto) {
    const { firstName, lastName, displayName, email, appName, appSupportEmail } = payload
    const link = process.env.NOVA_APP_UI_URL
    const from = this.buildFromHeader(appName, appSupportEmail)

    const sentMessageInfo = await this.handleSendMail({
      to: email,
      from,
      subject: `Welcome to ${appName}`,
      template: 'createdOrgAndFirstUser',
      context: {
        firstName,
        lastName,
        displayName,
        email,
        link,
        appName,
        appSupportEmail,
      },
    })
    this.logger.log({ ...payload, sentMessageInfo }, getLogName())
    return sentMessageInfo
  }

  async sendCreateUserMessage(payload: UserCreateEmailDto) {
    const { firstName, lastName, displayName, email, resetPasswordToken: token, appName, appSupportEmail } = payload

    const link = `${process.env.NOVA_APP_UI_URL}/auth/password/reset?token=${token}`
    const from = this.buildFromHeader(appName, appSupportEmail)

    const sentMessageInfo = await this.handleSendMail({
      to: email,
      from,
      subject: `Welcome to ${appName}`,
      template: 'createdUser',
      context: {
        firstName,
        lastName,
        displayName,
        email,
        link,
        appName,
        appSupportEmail,
      },
    })
    this.logger.log({ firstName, lastName, displayName, email, sentMessageInfo, appName, appSupportEmail }, getLogName())
    return sentMessageInfo
  }

  async sendInviteUserToOrgMessage(payload: UserInviteEmailDto) {
    const { firstName, lastName, displayName, email, appName, appSupportEmail } = payload

    const link = `${process.env.NOVA_APP_UI_URL}/auth/signin`
    const from = this.buildFromHeader(appName, appSupportEmail)

    const sentMessageInfo = await this.handleSendMail({
      to: email,
      from,
      subject: `${appName} organizations updated`,
      template: 'invitedUser',
      context: {
        firstName,
        lastName,
        displayName,
        email,
        link,
        appName,
        appSupportEmail,
      },
    })
    this.logger.log({ firstName, lastName, displayName, email, sentMessageInfo, appName, appSupportEmail }, getLogName())
    return sentMessageInfo
  }
}
