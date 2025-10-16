import { Body, Controller, Get, Patch, Delete, Param, UseGuards, Req, Post, HttpCode, Query } from '@nestjs/common'

import { RequestWithUser, Role, RoleAndOrgsGuard } from '@app/auth'
import { UpdateUserDto } from './dtos/update-user.dto'
import { UsersService } from './users.service'
import { GetUsersDto } from './dtos/get-users.dto'
import { CreateUserDto } from './dtos/create-user.dto'
import { InviteUserDto } from './dtos/invite-user.dto'
import { AddOrgsToEntityDto, RemoveOrgFromEntityDto } from '@app/helpers'
import { EmailService } from '../email/email.service'
import { CreateSavedViewDto, DeleteSavedViewDto, UpdateSavedViewDto } from './dtos/save-view.dto'

@Controller('api/v1/users')
export class UsersController {
  constructor(
    private usersService: UsersService,
    private emailService: EmailService
  ) {}

  @UseGuards(RoleAndOrgsGuard(Role.Admin))
  @Post()
  async createUser(@Req() request: RequestWithUser, @Body() body: CreateUserDto) {
    const newUser = await this.usersService.createOne(body, request.user)
    const userCreatedMsg = {
      email: newUser.email,
      firstName: newUser.firstName,
      lastName: newUser.lastName,
      displayName: newUser.displayName,
      id: newUser.id,
      resetPasswordToken: newUser.resetPasswordToken,
      resetPasswordTokenExpiresAt: newUser.resetPasswordTokenExpiresAt,
      appName: process.env.APP_NAME,
      appSupportEmail: process.env.MAILER_SUPPORT_EMAIL,
    }
    await this.emailService.sendCreateUserMessage(userCreatedMsg)
    return newUser
  }

  @UseGuards(RoleAndOrgsGuard(Role.Admin))
  @Post('/invite')
  async inviteUserToOrg(@Req() request: RequestWithUser, @Body() body: InviteUserDto) {
    const invitedUser = await this.usersService.inviteOne(body, request.user)
    const userInvitedMsg = {
      email: invitedUser.email,
      firstName: invitedUser.firstName,
      lastName: invitedUser.lastName,
      displayName: invitedUser.displayName,
      id: invitedUser.id,
      appName: process.env.APP_NAME,
      appSupportEmail: process.env.MAILER_SUPPORT_EMAIL,
    }
    await this.emailService.sendInviteUserToOrgMessage(userInvitedMsg)
    return { status: 'OK', invitedUserEmail: invitedUser.email }
  }

  @UseGuards(RoleAndOrgsGuard(Role.User))
  @Get('/:id')
  async findUserById(@Param('id') id: string, @Req() request: RequestWithUser) {
    const user = await this.usersService.findOneById(parseInt(id), request.user.orgIds)
    return user
  }

  @UseGuards(RoleAndOrgsGuard(Role.User))
  @Post('/get')
  @HttpCode(200)
  findManyUsers(@Body() body: GetUsersDto) {
    return this.usersService.findMany(body)
  }

  @UseGuards(RoleAndOrgsGuard(Role.User))
  @Patch('/:id')
  async updateUserById(@Param('id') id: string, @Req() request: RequestWithUser, @Body() body: UpdateUserDto) {
    const updatedUser = await this.usersService.updateOneById(parseInt(id), body, request.user)
    return updatedUser
  }

  @UseGuards(RoleAndOrgsGuard(Role.Admin))
  @Delete('/:id')
  async removeUserById(@Param('id') id: string, @Req() request: RequestWithUser) {
    const removedUser = await this.usersService.removeOneById(parseInt(id), request.user)
    return removedUser
  }

  @UseGuards(RoleAndOrgsGuard(Role.Admin))
  @Post('/:id/add-orgs')
  async addOrgsToUser(@Param('id') id: string, @Req() request: RequestWithUser, @Body() body: AddOrgsToEntityDto) {
    const updatedUser = await this.usersService.addOrgsToUser(parseInt(id), body, request.user)
    return updatedUser
  }

  @UseGuards(RoleAndOrgsGuard(Role.Admin))
  @Post('/:id/remove-org')
  async removeOrgFromUser(@Param('id') id: string, @Req() request: RequestWithUser, @Body() body: RemoveOrgFromEntityDto) {
    const updatedUser = await this.usersService.removeOrgFromUser(parseInt(id), body, request.user)
    return updatedUser
  }

  @UseGuards(RoleAndOrgsGuard(Role.User))
  @Post('/:id/savedViews')
  @HttpCode(200)
  saveCurrentView(@Body() body: CreateSavedViewDto, @Req() request: RequestWithUser) {
    return this.usersService.saveCurrentView(body, request.user)
  }

  @UseGuards(RoleAndOrgsGuard(Role.User))
  @Patch('/:id/savedViews')
  async updateSavedViewById(@Req() request: RequestWithUser, @Body() body: UpdateSavedViewDto) {
    const updatedUser = await this.usersService.updateSavedViewByTitle(body, request.user)
    return updatedUser
  }

  @UseGuards(RoleAndOrgsGuard(Role.User))
  @Delete('/:id/savedViews')
  async deleteSavedView(@Query() query: DeleteSavedViewDto, @Req() request: RequestWithUser) {
    const updatedUser = await this.usersService.deleteSavedViewByTitle(query, request.user)
    return updatedUser
  }
}
