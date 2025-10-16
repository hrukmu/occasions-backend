import { Body, Controller, Patch, Delete, Param, UseGuards, Req, Post, HttpCode, Get } from '@nestjs/common'
import { RequestWithUser, Role, RoleAndOrgsGuard } from '@app/auth'

import { UpdateOrganizationDto } from './dtos/update-organization.dto'
import { OrganizationsService } from './organizations.service'
import { GetOrganizationsDto } from './dtos/get-organizations.dto'
import { CreateOrganizationDto } from './dtos/create-organization.dto'

@Controller('api/v1/organizations')
export class OrganizationsController {
  constructor(private organizationsService: OrganizationsService) {}

  @UseGuards(RoleAndOrgsGuard(Role.Admin))
  @Post()
  createOne(@Req() req: RequestWithUser, @Body() body: CreateOrganizationDto) {
    return this.organizationsService.createOneAndAddCreatingUser(body, req.user)
  }

  @UseGuards(RoleAndOrgsGuard(Role.User))
  @Get('/:id')
  async findUserById(@Param('id') id: string, @Req() request: RequestWithUser) {
    const org = await this.organizationsService.findOneById(parseInt(id), request.user.orgIds)
    return org
  }

  @UseGuards(RoleAndOrgsGuard(Role.User))
  @Post('get')
  @HttpCode(200)
  findManyOrganizations(@Body() query: GetOrganizationsDto) {
    return this.organizationsService.findMany(query)
  }

  @UseGuards(RoleAndOrgsGuard(Role.Admin))
  @Patch('/:orgId')
  async updateOrganizationById(@Param('orgId') id: string, @Req() req: RequestWithUser, @Body() body: UpdateOrganizationDto) {
    const updatedOrg = await this.organizationsService.updateOneById(parseInt(id), body, req.user)
    return updatedOrg
  }

  @UseGuards(RoleAndOrgsGuard(Role.Admin))
  @Delete('/:orgId')
  async removeOrganizationById(@Param('orgId') id: string, @Req() req: RequestWithUser) {
    const removedOrg = await this.organizationsService.removeOneById(parseInt(id), req.user.orgIds)
    return removedOrg
  }
}
