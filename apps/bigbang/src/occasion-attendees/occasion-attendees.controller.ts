import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards, Req, HttpCode } from '@nestjs/common'
import { RequestWithUser, RoleAndOrgsGuard, Role } from '@app/auth'
import { CreateOccasionAttendeeDto } from './dtos/create-occasion-attendee.dto'
import { GetOccasionAttendeesDto } from './dtos/get-occasion-attendees.dto'
import { UpdateOccasionAttendeeDto } from './dtos/update-occasion-attendee.dto'
import { OccasionAttendeesWithCountDto } from './dtos/occasion-attendees-with-count.dto'
import { OccasionAttendeesService } from './occasion-attendees.service'

@Controller('api/v1/occasion-attendees')
export class OccasionAttendeesController {
  constructor(private readonly occasionAttendeesService: OccasionAttendeesService) {}

  @UseGuards(RoleAndOrgsGuard(Role.Superadmin))
  @Post()
  async create(@Body() createOccasionAttendeeDto: CreateOccasionAttendeeDto, @Req() request: RequestWithUser) {
    return this.occasionAttendeesService.createOne(createOccasionAttendeeDto, request.user)
  }

  @UseGuards(RoleAndOrgsGuard(Role.Superadmin))
  @Post('get')
  @HttpCode(200)
  async findAll(@Body() query: GetOccasionAttendeesDto): Promise<OccasionAttendeesWithCountDto> {
    return this.occasionAttendeesService.findMany(query)
  }

  @UseGuards(RoleAndOrgsGuard(Role.Superadmin))
  @Get(':id')
  async findOne(@Param('id') id: string, @Req() request: RequestWithUser) {
    return this.occasionAttendeesService.getOneById(+id, request.user.orgIds)
  }

  @UseGuards(RoleAndOrgsGuard(Role.Superadmin))
  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() updateOccasionAttendeeDto: UpdateOccasionAttendeeDto,
    @Req() request: RequestWithUser
  ) {
    return this.occasionAttendeesService.updateOneById(+id, updateOccasionAttendeeDto, request.user)
  }

  @UseGuards(RoleAndOrgsGuard(Role.Superadmin))
  @Delete(':id')
  async remove(@Param('id') id: string, @Req() request: RequestWithUser) {
    return this.occasionAttendeesService.removeOneById(+id, request.user)
  }
}
