import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards, Req, HttpCode } from '@nestjs/common'
import { RequestWithUser, RoleAndOrgsGuard, Role } from '@app/auth'
import { CreateOccasionTypeDto } from './dtos/create-occasion-type.dto'
import { GetOccasionTypesDto } from './dtos/get-occasion-types.dto'
import { UpdateOccasionTypeDto } from './dtos/update-occasion-type.dto'
import { OccasionTypesWithCountDto } from './dtos/occasion-types-with-count.dto'
import { AddOrgsToEntityDto, RemoveOrgFromEntityDto } from '@app/helpers'
import { OccasionTypesService } from './occasion-types.service'

@Controller('api/v1/occasion-types')
export class OccasionTypesController {
  constructor(private readonly occasionTypesService: OccasionTypesService) {}

  @UseGuards(RoleAndOrgsGuard(Role.Superadmin))
  @Post()
  async create(@Body() createOccasionTypeDto: CreateOccasionTypeDto, @Req() request: RequestWithUser) {
    return this.occasionTypesService.createOne(createOccasionTypeDto, request.user)
  }

  @UseGuards(RoleAndOrgsGuard(Role.Superadmin))
  @Post('get')
  @HttpCode(200)
  async findAll(@Body() query: GetOccasionTypesDto): Promise<OccasionTypesWithCountDto> {
    return this.occasionTypesService.findMany(query)
  }

  @UseGuards(RoleAndOrgsGuard(Role.Superadmin))
  @Get(':id')
  async findOne(@Param('id') id: string, @Req() request: RequestWithUser) {
    return this.occasionTypesService.getOneById(+id, request.user.orgIds)
  }

  @UseGuards(RoleAndOrgsGuard(Role.Superadmin))
  @Patch(':id')
  async update(@Param('id') id: string, @Body() updateOccasionTypeDto: UpdateOccasionTypeDto, @Req() request: RequestWithUser) {
    return this.occasionTypesService.updateOneById(+id, updateOccasionTypeDto, request.user)
  }

  @UseGuards(RoleAndOrgsGuard(Role.Superadmin))
  @Delete(':id')
  async remove(@Param('id') id: string, @Req() request: RequestWithUser) {
    return this.occasionTypesService.removeOneById(+id, request.user)
  }

  @UseGuards(RoleAndOrgsGuard(Role.Superadmin))
  @Post(':id/add-orgs')
  async addOrgsToOccasionType(@Param('id') id: string, @Req() request: RequestWithUser, @Body() body: AddOrgsToEntityDto) {
    return this.occasionTypesService.addOrgsToOccasionType(+id, body, request.user)
  }

  @UseGuards(RoleAndOrgsGuard(Role.Superadmin))
  @Post(':id/remove-org')
  async removeOrgFromOccasionType(
    @Param('id') id: string,
    @Req() request: RequestWithUser,
    @Body() body: RemoveOrgFromEntityDto
  ) {
    return this.occasionTypesService.removeOrgFromOccasionType(+id, body, request.user)
  }
}
