import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards, Req, HttpCode } from '@nestjs/common'
import { RequestWithUser, RoleAndOrgsGuard, Role } from '@app/auth'
import { CreateOccasionDto } from './dtos/create-occasion.dto'
import { GetOccasionsDto } from './dtos/get-occasions.dto'
import { UpdateOccasionDto } from './dtos/update-occasion.dto'
import { OccasionsWithCountDto } from './dtos/occasions-with-count.dto'
import { OccasionsService } from './occasions.service'

@Controller('api/v1/occasions')
export class OccasionsController {
  constructor(private readonly occasionsService: OccasionsService) {}

  @UseGuards(RoleAndOrgsGuard(Role.User))
  @Post()
  async create(@Body() createOccasionDto: CreateOccasionDto, @Req() request: RequestWithUser) {
    return this.occasionsService.createOne(createOccasionDto, request.user)
  }

  @UseGuards(RoleAndOrgsGuard(Role.User))
  @Post('get')
  @HttpCode(200)
  async findAll(@Body() query: GetOccasionsDto): Promise<OccasionsWithCountDto> {
    return this.occasionsService.findMany(query)
  }

  @UseGuards(RoleAndOrgsGuard(Role.User))
  @Get(':id')
  async findOne(@Param('id') id: string, @Req() request: RequestWithUser) {
    return this.occasionsService.findOneById(+id, request.user)
  }

  @UseGuards(RoleAndOrgsGuard(Role.User))
  @Patch(':id')
  async update(@Param('id') id: string, @Body() updateOccasionDto: UpdateOccasionDto, @Req() request: RequestWithUser) {
    return this.occasionsService.updateOneById(+id, updateOccasionDto, request.user)
  }

  @UseGuards(RoleAndOrgsGuard(Role.User))
  @Delete(':id')
  async remove(@Param('id') id: string, @Req() request: RequestWithUser) {
    return this.occasionsService.removeOneById(+id, request.user)
  }
}
