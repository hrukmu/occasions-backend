import { Injectable, BadRequestException, Logger, UnauthorizedException } from '@nestjs/common'
import { DataSource } from 'typeorm'
import {
  checkPasswordRequirements,
  createPasswordRecoveryToken,
  generateVerificationCode,
  hashAuthCode,
  hashPassword,
  Role,
  SerializedUser,
  validateAuthCode,
  validatePassword,
} from '@app/auth'
import { User } from '../users/user.entity'
import { UsersService } from '../users/users.service'
import { OrganizationsService } from '../organizations/organizations.service'
import { SignInUserWithEmailDto } from './dtos/sign-in-with-email.dto'
import { ForgotPasswordDto } from './dtos/forgot-password.dto'
import { ResetPasswordDto } from './dtos/reset-password.dto'
import { AuthCodeVerificationDto } from './dtos/auth-code-verification.dto'
import { UserAndAuthCodeDto } from './dtos/user-and-authCode.dto'
import { GoogleOAuthUserDto } from './dtos/google-oauth-user.dto'
import { getLogName, logErrorMessage } from '@app/helpers'
import { RedisService } from '@app/redis'
import { Organization } from '../organizations/organization.entity'
import { CreateFirstOrgUserDto } from '../users/dtos/create-user.dto'
import { faker } from '@faker-js/faker'
import { ResetTokenResultDto } from '../users/dtos/reset-token-result.dto'

@Injectable()
export class AuthService {
  constructor(
    private readonly dataSource: DataSource,
    private usersService: UsersService,
    private redisService: RedisService,
    private organizationsService: OrganizationsService
  ) {}

  private readonly logger = new Logger(AuthService.name)

  async getCurrentUser(loggedInUser: SerializedUser) {
    const user = await this.usersService.findOneById(loggedInUser.id, loggedInUser.orgIds)
    this.logger.log({ loggedInUser, userId: user.id }, getLogName())
    return user
  }

  async signupWithEmail(user: CreateFirstOrgUserDto): Promise<User> {
    checkPasswordRequirements(user.password)
    const existingUserWithEmail = await this.usersService.findOneByEmailGloballyOrReturnNull(user.email)
    if (existingUserWithEmail) {
      throw new BadRequestException('User with that email already exists')
    }
    const existingUserWithDisplayName = await this.usersService.findOneByDisplayNameGloballyOrReturnNull(user.displayName)
    if (existingUserWithDisplayName) {
      throw new BadRequestException('User with that display name already exists')
    }
    const orgTitle = await this.generateRandomFunnyUniqueOrgTitle(user.displayName)

    const hashedPassword = await hashPassword(user.password)
    return this.dataSource
      .transaction(async (manager) => {
        const novaBotUser = this.usersService.getNovaBotUser()
        const userRepo = manager.getRepository(User)
        const orgRepo = manager.getRepository(Organization)
        // Create user entity
        const userPayload = { ...user, role: Role.Admin, acceptedInviteOn: new Date(), password: hashedPassword }
        const newUser = userRepo.create(userPayload)
        const savedUser = await userRepo.save(newUser)
        // Create organization entity
        const orgPayload = { title: orgTitle, status: 'Active', createdBy: savedUser.id, users: [savedUser, novaBotUser] }
        const newOrg = orgRepo.create(orgPayload)
        const savedOrg = await orgRepo.save(newOrg)
        this.logger.log({ email: savedUser.email, newUserId: savedUser.id, newOrgId: savedOrg.id })
        return this.usersService.cleanUserData(savedUser)
      })
      .catch((error) => {
        logErrorMessage(error, this.logger, getLogName(), user)
        throw new BadRequestException('Unable to sign up')
      })
  }

  async signinWithEmail(credentials: SignInUserWithEmailDto) {
    const { email, password } = credentials
    this.logger.log({ email: email }, getLogName())

    if (!email || !password) {
      throw new BadRequestException('Invalid credentials')
    }

    const user = await this.usersService.findOneByEmailGlobally(credentials.email, true)

    if (!user || !user.password) {
      throw new BadRequestException('Invalid credentials')
    }

    if (user.becameInactiveOn) {
      this.logger.log({ msg: 'Inactive user attempts to login', userId: user.id, email }, getLogName())
      throw new BadRequestException('Unable to login. Please contact your organization admin')
    }

    let remainingAttempts = user.remainingAttempts
    const lockoutEndTime = user.lockoutEndTime

    if (lockoutEndTime && lockoutEndTime > new Date()) {
      const remainingTimeInMinutes = Math.ceil((lockoutEndTime.getTime() - Date.now()) / 1000 / 60)
      throw new UnauthorizedException(`You are locked out of your account for ${remainingTimeInMinutes} more minutes.`)
    }

    const isPasswordMatching = await validatePassword(user.password, password)
    if (isPasswordMatching) {
      user.remainingAttempts = 5
      user.lockoutEndTime = null
      const userAndAuthCode = await this.addVerificationCodeToUser(user)
      this.logger.log({ email: email, userId: user.id, message: 'verification code added' }, getLogName())
      return userAndAuthCode
    } else {
      remainingAttempts = remainingAttempts - 1
      const shouldUserBeLockedOut = remainingAttempts < 1
      if (shouldUserBeLockedOut) {
        const lockedOutUser = await this.usersService.startUserTempAuthLockout(user)
        const remainingTimeInMinutes = Math.ceil((lockedOutUser.lockoutEndTime.getTime() - Date.now()) / 1000 / 60)
        throw new UnauthorizedException(`You are locked out of your account for ${remainingTimeInMinutes} minutes.`)
      } else {
        const updatedUser = await this.usersService.decreaseRemainingAttmptsToLogin(user, remainingAttempts)
        this.logger.log({ hhMsg: 'Invalid credentials', userId: updatedUser.id, remainingAttempts }, getLogName())
        throw new BadRequestException(`Invalid credentials. You have ${updatedUser.remainingAttempts} attempts remaining.`)
      }
    }
  }

  async generateRandomFunnyUniqueOrgTitle(displayName: string): Promise<string> {
    let orgTitle = ''
    let existingOrg = null

    do {
      const verb = faker.word.verb()
      const animal = faker.animal.type()
      const capitalizedDisplayName = displayName.charAt(0).toUpperCase() + displayName.slice(1)
      const capitalizedVerb = verb.charAt(0).toUpperCase() + verb.slice(1)
      const capitalizedAnimal = animal.charAt(0).toUpperCase() + animal.slice(1)
      orgTitle = `${capitalizedDisplayName}'s ${capitalizedVerb} ${capitalizedAnimal}`

      existingOrg = await this.organizationsService.findOneByTitleGlobally(orgTitle)
    } while (existingOrg)

    return orgTitle
  }

  async addVerificationCodeToUser(user: User): Promise<UserAndAuthCodeDto> {
    const authCode = generateVerificationCode()
    const hashedAuthCode = await hashAuthCode(authCode)
    const verificationCodeExpiresAt = new Date(Date.now() + 900000) // 15 minutes
    const updatedUser = await this.usersService.setVerificationCode(user, hashedAuthCode, verificationCodeExpiresAt)
    return { user: updatedUser, plainTextAuthCode: authCode }
  }

  async validateVerificationCode(attrs: AuthCodeVerificationDto): Promise<User> {
    const user = await this.usersService.findOneByEmailGlobally(attrs.email, true)
    if (!user.authCodeExpiresAt || user.authCodeExpiresAt.valueOf() < Date.now()) {
      this.logger.error({ errorMessage: 'Code expired', email: attrs.email }, getLogName())
      throw new UnauthorizedException('Unable to login with those credentials')
    }
    const isCodeMatching = await validateAuthCode(user.authCode, attrs.authCode)
    if (!isCodeMatching) {
      this.logger.error({ errorMessage: 'Invalid code', email: attrs.email }, getLogName())
      throw new UnauthorizedException('Unable to login with those credentials')
    }
    this.logger.log({ codeUserId: user.id }, getLogName())
    return user
  }

  async createPasswordRecoveryToken(credentials: ForgotPasswordDto): Promise<ResetTokenResultDto | null> {
    const user = await this.usersService.findOneByEmailGlobally(credentials.email)
    if (!user) {
      return null
    }
    const token = createPasswordRecoveryToken()
    const resetPasswordTokenExpiresAt = new Date(Date.now() + 3600000) // 1 hour
    const resetTokenResult = await this.usersService.setRecoveryToken(user, token, resetPasswordTokenExpiresAt)
    this.logger.log({ credentials }, getLogName())
    return resetTokenResult
  }

  async resetPassword(attrs: ResetPasswordDto) {
    this.logger.log(getLogName())
    if (attrs.newPassword !== attrs.newPasswordConfirmation) {
      throw new BadRequestException('Passwords do not match')
    }
    checkPasswordRequirements(attrs.newPassword)
    const { user, tokenExpiresAt, token } = await this.usersService.findOneByTokenGlobally(attrs.token)

    if (!tokenExpiresAt || new Date(tokenExpiresAt).getTime() <= Date.now()) {
      this.logger.error({ errorMessage: 'attempting to reset password with expired token', userId: user.id }, getLogName())
      throw new BadRequestException('Unable to reset password because the token expired')
    }
    if (token !== attrs.token) {
      this.logger.error({ errorMessage: 'attempting to reset password with invalid token', userId: user.id }, getLogName())
      throw new BadRequestException('Invalid token')
    }
    const hashedPassword = await hashPassword(attrs.newPassword)
    const updatedUser = await this.usersService.resetPassword(user, hashedPassword)
    const userOrgs = updatedUser.organizations.map(({ id, title }) => ({ id, title }))
    this.logger.log({ userId: updatedUser.id }, getLogName())
    return { ...updatedUser, userOrgs }
  }

  async signinWithGoogle(googleUser: GoogleOAuthUserDto): Promise<User> {
    // First, try to find an existing user by googleId
    let user = await this.usersService.findOneByGoogleIdGlobally(googleUser.googleId)

    if (!user) {
      // If no user found by googleId, try to find by email
      user = await this.usersService.findOneByEmailGloballyOrReturnNull(googleUser.email)

      if (user) {
        // If user exists with this email but no googleId, update with googleId
        // We need to update this directly since googleId is an internal field
        await this.dataSource
          .createQueryBuilder()
          .update(User)
          .set({ googleId: googleUser.googleId })
          .where('id = :id', { id: user.id })
          .execute()

        // Refetch the user to get the updated data
        user = await this.usersService.findOneByGoogleIdGlobally(googleUser.googleId)
        this.logger.log(
          { userId: user.id, googleId: googleUser.googleId, novaMsg: 'Updated existing user with Google ID' },
          getLogName()
        )
      } else {
        // Create new user for Google OAuth
        user = await this.usersService.createGoogleUser(googleUser)
        this.logger.log({ userId: user.id, googleId: googleUser.googleId, novaMsg: 'Created new Google user' }, getLogName())
      }
    } else {
      this.logger.log({ userId: user.id, googleId: googleUser.googleId, message: 'Found existing Google user' }, getLogName())
    }

    return user
  }

  async removeUsersSessions() {
    const sessionKeys = await this.redisService.getKeys('sess:*')

    this.logger.log({ sessionKeys }, getLogName())

    if (sessionKeys.length) {
      for (const key of sessionKeys) {
        await this.redisService.delete(key)
      }
    }
  }
}
