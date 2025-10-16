import {
  BadRequestException,
  forwardRef,
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common'
import { DataSource, Repository } from 'typeorm'
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm'
import { DateTime } from 'luxon'

import { createPasswordRecoveryToken, Role, SerializedUser, AuthSessionsService } from '@app/auth'
import {
  addExpressions,
  ConditionType,
  Expression,
  getLogName,
  getQueryLimit,
  getQuerySort,
  getWhereQuery,
  makeDbRemoveRequest,
  makeDbRequest,
  makeDbRequestCount,
  makeDbSaveRequest,
  QueryOperator,
  checkIfUserHasRequiredRole,
  validateUserHasAccessToAllOrgs,
  StatusOkDto,
} from '@app/helpers'
import { RedisService } from '@app/redis'

import { CreateUserDto } from './dtos/create-user.dto'
import { GetUsersDto } from './dtos/get-users.dto'
import { UpdateUserDto } from './dtos/update-user.dto'
import { OrganizationsService } from '../organizations/organizations.service'
import { UsersWithCountDto } from './dtos/users-with-count.dto'
import { User } from './user.entity'
import { InviteUserDto } from './dtos/invite-user.dto'
import { AddOrgsToEntityDto, RemoveOrgFromEntityDto } from '@app/helpers'
import { getUsersCountQuery, getUsersDatagridQuery } from './queries/usersQuery'
import { GoogleOAuthUserDto } from '../auth/dtos/google-oauth-user.dto'
import { CreateSavedViewDto, DeleteSavedViewDto, UpdateSavedViewDto } from './dtos/save-view.dto'
import { addOrgsToUserQuery, removeOrgFromUserQuery } from './queries/userOrgsQuery'
import { ResetTokenResultDto } from './dtos/reset-token-result.dto'

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private repo: Repository<User>,
    @Inject(forwardRef(() => OrganizationsService)) private organizationsService: OrganizationsService,
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly redisService: RedisService,
    private readonly authSessionsService: AuthSessionsService
  ) {}

  private readonly logger = new Logger(UsersService.name)

  async saveCurrentView(newSavedView: CreateSavedViewDto, creatingUser: SerializedUser): Promise<User> {
    const existingUser = await this.findOneById(creatingUser.id, creatingUser.orgIds)
    const existingSavedViews = existingUser.savedViews || []
    const existingViewWithTitle = existingSavedViews.find((savedView) => {
      return savedView.title === newSavedView.title && savedView.datagridId === newSavedView.datagridId
    })
    if (existingViewWithTitle) {
      throw new BadRequestException(`Another saved view with title "${newSavedView.title}" already exists.`)
    }

    Object.assign(existingUser, { savedViews: [...existingSavedViews, newSavedView], lastModifiedBy: creatingUser.id })
    const [updatedUser] = await makeDbSaveRequest(this.repo, [existingUser], this.logger)
    this.logger.log({ newSavedView, creatingUser, updatedUserId: updatedUser.id }, getLogName())
    return this.cleanUserData(updatedUser)
  }

  async updateSavedViewByTitle(options: UpdateSavedViewDto, modifyingUser: SerializedUser): Promise<User> {
    const existingUser = await this.findOneById(modifyingUser.id, modifyingUser.orgIds)
    const existingSavedViews = existingUser.savedViews || []
    const existingViewIndex = existingSavedViews.findIndex((savedView) => {
      return savedView.title === options.oldTitle && savedView.datagridId === options.datagridId
    })
    if (existingViewIndex === -1) {
      throw new BadRequestException(`The view to update was not found.`)
    }
    const existingView = existingSavedViews[existingViewIndex]
    const updatedViewPayload: CreateSavedViewDto = { ...existingView, title: options.title, state: options.state }
    existingSavedViews.splice(existingViewIndex, 1, updatedViewPayload)
    Object.assign(existingUser, { savedViews: [...existingSavedViews], lastModifiedBy: modifyingUser.id })
    const [updatedUser] = await makeDbSaveRequest(this.repo, [existingUser], this.logger)
    this.logger.log({ updatedViewPayload, modifyingUser, updatedUserId: updatedUser.id, options }, getLogName())
    return this.cleanUserData(updatedUser)
  }

  async deleteSavedViewByTitle(options: DeleteSavedViewDto, deletingUser: SerializedUser): Promise<User> {
    const existingUser = await this.findOneById(deletingUser.id, deletingUser.orgIds)
    const existingSavedViews = existingUser.savedViews || []
    const updatedViews = existingSavedViews.filter((savedView) => {
      return savedView.title !== options.title || savedView.datagridId !== options.datagridId
    })
    Object.assign(existingUser, { savedViews: updatedViews, lastModifiedBy: deletingUser.id })
    const [updatedUser] = await makeDbSaveRequest(this.repo, [existingUser], this.logger)
    this.logger.log({ deletingUser, updatedUserId: updatedUser.id, options }, getLogName())
    return this.cleanUserData(updatedUser)
  }

  async createOne(options: CreateUserDto, creatingUser: SerializedUser): Promise<User> {
    const existingUser = await this.findOneByEmailGloballyOrReturnNull(options.email)
    if (existingUser) {
      throw new BadRequestException(`Another user with email "${options.email}" already exists. Consider inviting them instead.`)
    }
    const { orgIds, ...attrs } = options
    this.validateRole(attrs.role, creatingUser.role)
    const organizations = await this.organizationsService.findManyByIds(orgIds)
    const newUser = this.repo.create(attrs)
    newUser.createdBy = creatingUser.id
    newUser.organizations = organizations
    newUser.resetPasswordToken = createPasswordRecoveryToken()
    newUser.resetPasswordTokenExpiresAt = new Date(Date.now() + 3600000 * 24 * 7) // 7 days

    const [savedUser] = await makeDbSaveRequest(this.repo, [newUser], this.logger, true)

    this.logger.log({ options, newUserId: savedUser.id, creatingUser }, getLogName())
    return this.cleanUserData(savedUser)
  }

  cleanUserData<T extends User | User[]>(data: T): T {
    const excludedFields = [
      'password',
      'resetPasswordToken',
      'resetPasswordTokenExpiresAt',
      'authCode',
      'authCodeExpiresAt',
      'googleId',
    ]

    if (Array.isArray(data)) {
      return data.map((user) => {
        excludedFields.forEach((field) => delete user[field.toString()])
        return user
      }) as T
    } else {
      excludedFields.forEach((field) => delete data[field.toString()])
      return data
    }
  }

  async inviteOne(options: InviteUserDto, invitingUser: SerializedUser): Promise<User> {
    const { orgIds, email } = options
    const userToBeInvited = await this.findOneByEmailGlobally(email)
    const userWithUpdatedOrgs = await this.addOrgsToUser(userToBeInvited.id, { orgIds }, invitingUser)
    this.logger.log({ options, invitingUser, userId: userWithUpdatedOrgs.id }, getLogName())
    return this.cleanUserData(userWithUpdatedOrgs)
  }

  async findOneById(id: number, orgIds: number[]): Promise<User> {
    if (!orgIds?.length) {
      this.logger.error({ errorMessage: 'Organization ids are not valid', id, orgIds }, getLogName())
      throw new BadRequestException('Organization ids are not valid')
    }
    if (!id) {
      throw new BadRequestException('Id is not valid')
    }

    const expressions: Expression[] = [
      { category: 'organization.id', operator: 'in' as QueryOperator, value: orgIds },
      { category: '"user".id', operator: 'equals' as QueryOperator, value: id, conditionType: 'AND' },
    ]
    const payload = { orgIds, expressions }
    const { users } = await this.findMany(payload, false)
    if (users.length !== 1) {
      throw new NotFoundException('User was not found')
    }
    this.logger.log({ userEmail: users[0].email, orgIds, id }, getLogName())
    return users[0]
  }

  async findOneGlobally(id: number): Promise<User> {
    if (!id) {
      throw new BadRequestException('Id is not valid')
    }
    const queryRunner = this.dataSource.createQueryRunner('slave')
    const expressions: Expression[] = [{ category: '"user".id', operator: 'equals' as QueryOperator, value: id }]
    const whereQuery = getWhereQuery(expressions)
    const usersSQL = getUsersDatagridQuery(whereQuery.query, '', '')
    const users = await makeDbRequest(queryRunner, usersSQL, whereQuery.params, this.logger)
    if (users.length !== 1) {
      throw new NotFoundException('User was not found')
    }
    this.logger.log({ id, userEmail: users[0].email }, getLogName())
    return this.cleanUserData(users[0])
  }

  async findOneByEmailGlobally(email: string, shouldReturnSensitiveInfo = false): Promise<User> {
    if (!email) {
      throw new BadRequestException('Email is not provided')
    }
    const queryRunner = this.dataSource.createQueryRunner('slave')
    const expressions: Expression[] = [
      { category: 'LOWER("user"."email")', operator: 'equals' as QueryOperator, value: email.toLowerCase() },
    ]
    const whereQuery = getWhereQuery(expressions)
    const usersSQL = getUsersDatagridQuery(whereQuery.query, '', '')
    const users = await makeDbRequest(queryRunner, usersSQL, whereQuery.params, this.logger)
    if (users.length !== 1) {
      throw new NotFoundException('User was not found')
    }
    this.logger.log({ email, userId: users[0].id }, getLogName())
    return shouldReturnSensitiveInfo ? users[0] : this.cleanUserData(users[0])
  }

  async findOneByDisplayNameGloballyOrReturnNull(displayName: string): Promise<User | null> {
    if (!displayName) {
      throw new BadRequestException('Display name is not provided')
    }
    const queryRunner = this.dataSource.createQueryRunner('slave')
    const expressions: Expression[] = [
      { category: 'LOWER("user"."displayName")', operator: 'equals' as QueryOperator, value: displayName.toLowerCase() },
    ]
    const whereQuery = getWhereQuery(expressions)
    const usersSQL = getUsersDatagridQuery(whereQuery.query, '', '')
    const users = await makeDbRequest(queryRunner, usersSQL, whereQuery.params, this.logger)
    if (users.length !== 1) {
      return null
    }
    this.logger.log({ displayName, userId: users[0].id }, getLogName())
    return this.cleanUserData(users[0])
  }

  async findOneByEmailGloballyOrReturnNull(email: string, shouldReturnSensitiveInfo = false): Promise<User | null> {
    if (!email) {
      throw new BadRequestException('Email is not provided')
    }
    let user: User | null = null
    try {
      user = await this.findOneByEmailGlobally(email, shouldReturnSensitiveInfo)
    } catch (error) {
      if (error instanceof NotFoundException) {
        return null
      }
      throw error
    }
    this.logger.log({ email, userId: user.id }, getLogName())
    return user
  }

  async findOneByTokenGlobally(tokenToFind: string): Promise<ResetTokenResultDto> {
    if (!tokenToFind) {
      throw new BadRequestException('Token is not provided')
    }
    const queryRunner = this.dataSource.createQueryRunner('slave')
    const expressions: Expression[] = [
      { category: '"user"."resetPasswordToken"', operator: 'equals' as QueryOperator, value: tokenToFind },
    ]
    const whereQuery = getWhereQuery(expressions)
    const usersSQL = getUsersDatagridQuery(whereQuery.query, '', '')
    const users = await makeDbRequest(queryRunner, usersSQL, whereQuery.params, this.logger)
    if (users.length !== 1) {
      throw new NotFoundException('User was not found')
    }
    this.logger.log({ userId: users[0].id }, getLogName())
    const token = users[0].resetPasswordToken
    const tokenExpiresAt = users[0].resetPasswordTokenExpiresAt
    return { user: this.cleanUserData(users[0]), token, tokenExpiresAt }
  }

  async findMany(body: GetUsersDto, shouldReturnTotalCount = true): Promise<UsersWithCountDto> {
    const { expressions, sortModel, limit, offset, orgIds, excludeInactive, shouldShowInternalUsers = true, searchText } = body
    if (!orgIds?.length) {
      this.logger.error({ errorMessage: 'org ids were not provided', body }, getLogName())
      return { users: [], totalCount: 0 }
    }

    const queryRunner = this.dataSource.createQueryRunner('slave')
    const expressionsToAdd: Expression[] = [{ category: 'organization.id', operator: 'in' as QueryOperator, value: orgIds }]

    if (excludeInactive) {
      expressionsToAdd.push({
        category: '"user"."becameInactiveOn"',
        operator: 'isEmpty' as QueryOperator,
        conditionType: 'AND',
      })
    }

    if (!shouldShowInternalUsers) {
      expressionsToAdd.push({
        category: '"user"."isInternal"',
        operator: 'equals' as QueryOperator,
        value: false,
        conditionType: 'AND',
      })
    }

    let expressionsWithOtherData = addExpressions(expressionsToAdd, expressions, 'AND' as ConditionType)

    if (searchText) {
      const searchExpressions: Expression[] = [
        { category: '"user"."firstName"', operator: 'contains' as QueryOperator, value: searchText, conditionType: 'OR' },
        { category: '"user"."lastName"', operator: 'contains' as QueryOperator, value: searchText, conditionType: 'OR' },
        { category: '"user"."email"', operator: 'contains' as QueryOperator, value: searchText, conditionType: 'OR' },
      ]
      expressionsWithOtherData = addExpressions(searchExpressions, expressionsWithOtherData, 'AND' as ConditionType)
    }

    const whereQuery = getWhereQuery(expressionsWithOtherData)
    const querySort = getQuerySort(sortModel)
    const queryLimit = getQueryLimit(limit, offset)
    const usersSQL = getUsersDatagridQuery(whereQuery.query, querySort, queryLimit)
    const promises = [makeDbRequest(queryRunner, usersSQL, whereQuery.params, this.logger)]
    if (shouldReturnTotalCount) {
      const usersCountSql = getUsersCountQuery(whereQuery.query)
      promises.push(makeDbRequestCount(queryRunner, usersCountSql, whereQuery.params, this.logger))
    }
    const [users, totalCount] = await Promise.all(promises)
    return { users: this.cleanUserData(users), totalCount: totalCount || 0 }
  }

  async updateOneById(id: number, options: UpdateUserDto, modifyingUser: SerializedUser): Promise<User> {
    if (!id) {
      throw new BadRequestException('Id is not provided')
    }
    const user = await this.findOneById(id, modifyingUser.orgIds)
    const originalRole = user.role
    const originalIsInternal = user.isInternal
    if (user.role !== options.role) {
      if (user.id === modifyingUser.id) {
        // if modifying own role
        this.validateRole(options.role, modifyingUser.role)
      } else {
        // if modifying other user's role, we want to make sure that the other user role is not higher than the modifying user's role
        this.validateRole(user.role, modifyingUser.role)
        this.validateRole(options.role, modifyingUser.role)
      }
    }

    if (options.isInternal && options.isInternal !== user.isInternal) {
      this.validateUserCanUpdateInternalStatus(modifyingUser)
    }

    if (options.email) {
      const existingUserWithEmail = await this.findOneByEmailGloballyOrReturnNull(options.email)
      if (existingUserWithEmail && existingUserWithEmail.id !== id) {
        throw new BadRequestException(`Another user with email "${options.email}" already exists`)
      }
    }
    Object.assign(user, options)
    user.lastModifiedBy = modifyingUser.id
    if (options.isActive === false) {
      user.becameInactiveOn = new Date()
    } else {
      user.becameInactiveOn = null
    }
    const [updatedUser] = await makeDbSaveRequest(this.repo, [user], this.logger)

    // patch user in auth sessions if role or isInternal has changed
    const sessionsPatchPayload: Partial<SerializedUser> = {}
    if (options.role && options.role !== originalRole) {
      sessionsPatchPayload.role = user.role
    }
    if (options.isInternal && options.isInternal !== originalIsInternal) {
      sessionsPatchPayload.isInternal = user.isInternal
    }
    if (Object.keys(sessionsPatchPayload).length) {
      const numSessionsUpdated = await this.authSessionsService.patchUserInSessions(user.id, sessionsPatchPayload)
      this.logger.log({ id, options, modifyingUser, numSessionsUpdated, originalRole, originalIsInternal }, getLogName())
    }

    this.logger.log({ id, options, modifyingUser, updatedUserId: updatedUser.id }, getLogName())
    return this.cleanUserData(updatedUser)
  }

  async addOrgsToUser(userId: number, options: AddOrgsToEntityDto, modifyingUser: SerializedUser): Promise<User> {
    if (!userId) {
      throw new BadRequestException('User id is not provided')
    }
    if (!options.orgIds?.length) {
      throw new BadRequestException('Organization ids are not provided')
    }
    validateUserHasAccessToAllOrgs(modifyingUser, options.orgIds, this.logger)
    await this.findOneById(userId, modifyingUser.orgIds) // to ensure the user exists in the modifying user's orgs
    const queryRunner = this.dataSource.createQueryRunner('master')
    const addOrgsSQL = addOrgsToUserQuery(options.orgIds.length)
    await makeDbRequest(queryRunner, addOrgsSQL, [userId, ...options.orgIds], this.logger)
    const user = await this.findOneById(userId, modifyingUser.orgIds) // to get the updated user with updated organizations
    const numSessionsUpdated = await this.updateUserOrgsInSessions(user)
    this.logger.log({ userId, modifyingUser, options, numSessionsUpdated }, getLogName())
    return user
  }

  async removeOrgFromUser(userId: number, options: RemoveOrgFromEntityDto, modifyingUser: SerializedUser): Promise<User> {
    if (!userId) {
      throw new BadRequestException('User id is not provided')
    }
    if (!options.orgId) {
      throw new BadRequestException('Organization id is not provided')
    }
    validateUserHasAccessToAllOrgs(modifyingUser, [options.orgId], this.logger)
    const existingUser = await this.findOneById(userId, modifyingUser.orgIds) // to ensure the user exists in the modifying user's orgs
    if (existingUser.organizations.length <= 1) {
      throw new BadRequestException('Cannot remove the last organization from user')
    }
    const queryRunner = this.dataSource.createQueryRunner('master')
    const removeOrgSQL = removeOrgFromUserQuery()
    await makeDbRequest(queryRunner, removeOrgSQL, [userId, options.orgId], this.logger)
    const user = await this.findOneById(userId, modifyingUser.orgIds) // to get the updated user with updated organizations
    const numSessionsUpdated = await this.updateUserOrgsInSessions(user)
    this.logger.log({ userId, modifyingUser, options, numSessionsUpdated }, getLogName())
    return user
  }

  async updateUserOrgsInSessions(user: User) {
    const orgIds = user.organizations.map((org) => org.id)
    const numSessionsUpdated = await this.authSessionsService.patchUserInSessions(user.id, { orgIds, role: user.role })
    return numSessionsUpdated
  }

  async removeOneById(id: number, modifyingUser: SerializedUser): Promise<User> {
    if (!id) {
      throw new BadRequestException('User id is not provided')
    }
    const user = await this.findOneById(id, modifyingUser.orgIds)
    this.validateThatModifyingUserCanDeleteUser(user, modifyingUser)
    const [removedUser] = await makeDbRemoveRequest(this.repo, [user], this.logger)
    removedUser.id = id
    this.logger.log({ id, modifyingUser, removedUserEmail: removedUser.email }, getLogName())
    return this.cleanUserData(removedUser)
  }

  validateThatModifyingUserCanDeleteUser(userToBeDeleted: User, modifyingUser: SerializedUser) {
    if (modifyingUser.role === Role.Superadmin) {
      return true
    }
    const canModifyingUserDeleteUser = userToBeDeleted.organizations.every(({ id }) => modifyingUser.orgIds.includes(id))
    if (!canModifyingUserDeleteUser) {
      throw new BadRequestException(
        'The user belongs to other organizations that you do not belong to. Try removing the user from your orgs instead'
      )
    }
    return true
  }

  async setRecoveryToken(user: User, tokenToSet: string, resetPasswordTokenExpiresAt: Date): Promise<ResetTokenResultDto> {
    if (!user) {
      throw new BadRequestException('User is not provided')
    }
    if (!tokenToSet) {
      throw new BadRequestException('Token is not provided')
    }
    if (!resetPasswordTokenExpiresAt) {
      throw new BadRequestException('resetPasswordTokenExpiresAt is not provided')
    }
    user.resetPasswordToken = tokenToSet
    user.resetPasswordTokenExpiresAt = resetPasswordTokenExpiresAt
    const [updatedUser] = await makeDbSaveRequest(this.repo, [user], this.logger)
    this.logger.log({ novaMsg: 'token has been set', userId: user.id, resetPasswordTokenExpiresAt }, getLogName())
    const token = updatedUser.resetPasswordToken
    const tokenExpiresAt = resetPasswordTokenExpiresAt.toISOString()
    return { user: this.cleanUserData(updatedUser), token, tokenExpiresAt }
  }

  async setAuthCodeNull(user: User): Promise<User> {
    if (!user) {
      throw new BadRequestException('User is not provided')
    }
    user.authCode = null
    user.authCodeExpiresAt = null
    const [updatedUser] = await makeDbSaveRequest(this.repo, [user], this.logger)
    this.logger.log({ userId: updatedUser.id }, getLogName())
    return this.cleanUserData(updatedUser)
  }

  async setVerificationCode(user: User, authCode: string, verificationCodeExpiresAt: Date): Promise<User> {
    if (!user) {
      throw new BadRequestException('User is not provided')
    }
    if (!authCode) {
      throw new BadRequestException('authCode is not provided')
    }
    if (!verificationCodeExpiresAt) {
      throw new BadRequestException('verificationCodeExpiresAt is not provided')
    }
    user.authCode = authCode
    user.authCodeExpiresAt = verificationCodeExpiresAt
    const [updatedUser] = await makeDbSaveRequest(this.repo, [user], this.logger)
    this.logger.log({ userId: updatedUser.id, verificationCodeExpiresAt }, getLogName())
    return this.cleanUserData(updatedUser)
  }

  async startUserTempAuthLockout(user: User) {
    user.remainingAttempts = 5
    user.lockoutEndTime = DateTime.now().plus({ minutes: 15 }).toJSDate()
    const [updatedUser] = await makeDbSaveRequest(this.repo, [user], this.logger)
    this.logger.log({ userId: updatedUser.id, novaMsg: 'user locked out' }, getLogName())
    return this.cleanUserData(updatedUser)
  }

  async decreaseRemainingAttmptsToLogin(user: User, newRemainingAttempts: number) {
    user.remainingAttempts = newRemainingAttempts
    const [updatedUser] = await makeDbSaveRequest(this.repo, [user], this.logger)
    this.logger.log({ userId: updatedUser.id, novaMsg: 'user locked out' }, getLogName())
    return this.cleanUserData(updatedUser)
  }

  async resetPassword(user: User, newHashedPassword: string): Promise<User> {
    if (!user) {
      throw new BadRequestException('User is not provided')
    }
    if (!newHashedPassword) {
      throw new BadRequestException('New Password is not provided')
    }
    user.password = newHashedPassword
    user.resetPasswordToken = null
    user.resetPasswordTokenExpiresAt = null
    const [updatedUser] = await makeDbSaveRequest(this.repo, [user], this.logger)
    this.logger.log({ userId: updatedUser.id }, getLogName())
    return this.cleanUserData(updatedUser)
  }

  validateRole(userToBeUpdatedRole: Role, modifyingUserRole: Role) {
    if (!userToBeUpdatedRole) {
      throw new BadRequestException('User To Be Updated Role is not supplied')
    }
    if (!modifyingUserRole) {
      throw new BadRequestException('Modifying User Role is not supplied')
    }
    if (userToBeUpdatedRole && !Object.values(Role).includes(modifyingUserRole)) {
      throw new BadRequestException('Invalid role supplied')
    }

    const canAssignThisRole = checkIfUserHasRequiredRole(userToBeUpdatedRole, modifyingUserRole)
    if (!canAssignThisRole) {
      throw new BadRequestException(`You don't have sufficient privileges to assign the ${userToBeUpdatedRole} role`)
    }
  }

  validateUserCanUpdateInternalStatus(modifyingUser: SerializedUser) {
    if (!modifyingUser?.isInternal) {
      throw new BadRequestException('Only internal users can update isInternal')
    }
    return true
  }

  async loadNovaBotUserGlobally(): Promise<StatusOkDto> {
    const novaBotEmail = 'novabot@novaops.ai'
    const novaBotUser = await this.findOneByEmailGloballyOrReturnNull(novaBotEmail)
    if (!novaBotUser) {
      throw new InternalServerErrorException(`novaBot user with email ${novaBotEmail} does not exist`)
    }
    process.env.NOVA_BOT_USER = JSON.stringify(novaBotUser)
    return { status: 'OK' }
  }

  getSerializedNovaBotUser(): SerializedUser {
    const novaBotUser = this.getNovaBotUser()
    const serializedNovaBotUser = {
      id: novaBotUser.id,
      orgIds: novaBotUser.organizations.map((org) => org.id),
      role: novaBotUser.role,
      isInternal: novaBotUser.isInternal,
    }
    return serializedNovaBotUser
  }

  async findOneByGoogleIdGlobally(googleId: string): Promise<User | null> {
    if (!googleId) {
      this.logger.log({ novaMsg: 'Google user not found', googleId }, getLogName())
      return null
    }

    try {
      const queryRunner = this.dataSource.createQueryRunner('slave')
      const expressions: Expression[] = [{ category: '"user"."googleId"', operator: 'equals' as QueryOperator, value: googleId }]
      const whereQuery = getWhereQuery(expressions)
      const usersSQL = getUsersDatagridQuery(whereQuery.query, '', '')
      const users = await makeDbRequest(queryRunner, usersSQL, whereQuery.params, this.logger)

      if (users.length === 1) {
        this.logger.log({ googleId, userId: users[0].id }, getLogName())
        return this.cleanUserData(users[0])
      }

      return null
    } catch (error) {
      this.logger.error({ error: error.message, googleId }, getLogName())
      return null
    }
  }

  async createGoogleUser(googleUser: GoogleOAuthUserDto, role: Role = Role.Admin): Promise<User> {
    const userPayload = {
      email: googleUser.email,
      firstName: googleUser.firstName,
      lastName: googleUser.lastName,
      displayName: googleUser.displayName,
      googleId: googleUser.googleId,
      role: role,
      acceptedInviteOn: new Date(),
      isActive: true,
      organizations: [],
    }

    const newUser = this.repo.create(userPayload)
    const [savedUser] = await makeDbSaveRequest(this.repo, [newUser], this.logger, true)

    this.logger.log(
      {
        googleId: googleUser.googleId,
        email: googleUser.email,
        newUserId: savedUser.id,
        message: 'Created new Google OAuth user',
      },
      getLogName()
    )

    return this.cleanUserData(savedUser)
  }

  getNovaBotUser(): User {
    const novaBotUserStr = process.env.NOVA_BOT_USER || null
    if (!novaBotUserStr) {
      this.logger.error({ errorMessage: 'Nova bot user is undefined' }, getLogName())
      throw new NotFoundException('Nova bot user was not found')
    }
    const novaBotUser: User = JSON.parse(process.env.NOVA_BOT_USER)
    if (!novaBotUser) {
      this.logger.error({ errorMessage: 'Nova bot user was not found' }, getLogName())
      throw new NotFoundException('Nova bot user was not found')
    }
    return novaBotUser
  }
}
