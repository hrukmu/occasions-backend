import { Controller, Get, Post, Put, Delete, Body, Param, UseGuards, ParseIntPipe, HttpCode, Req } from '@nestjs/common'
import { RequestWithUser, RoleAndOrgsGuard, Role } from '@app/auth'
import { OccasionEventsService } from './occasion-events.service'
import { CreateOccasionEventDto } from './dtos/create-occasion-event.dto'
import { UpdateOccasionEventDto } from './dtos/update-occasion-event.dto'
import { GetOccasionEventsDto } from './dtos/get-occasion-events.dto'
import { ProcessOccasionEventDto } from './dtos/process-occasion-event.dto'
import { OccasionEventsWithCountDto } from './dtos/occasion-events-with-count.dto'
import { OccasionEvent } from './occasion-event.entity'

@Controller('api/v1/occasion-events')
@UseGuards(RoleAndOrgsGuard(Role.User))
export class OccasionEventsController {
  constructor(private readonly occasionEventsService: OccasionEventsService) {}

  @Post()
  async createOne(@Body() createEventDto: CreateOccasionEventDto, @Req() request: RequestWithUser): Promise<OccasionEvent> {
    return this.occasionEventsService.createOne(createEventDto, request.user)
  }

  @Post('get')
  @HttpCode(200)
  async findMany(@Body() getEventsDto: GetOccasionEventsDto): Promise<OccasionEventsWithCountDto> {
    return this.occasionEventsService.findMany(getEventsDto)
  }

  @Get('occasion/:occasionId')
  async findManyByOccasionId(
    @Param('occasionId', ParseIntPipe) occasionId: number,
    @Req() request: RequestWithUser
  ): Promise<OccasionEvent[]> {
    return this.occasionEventsService.findManyByOccasionId(occasionId, request.user)
  }

  @Get(':id')
  async findOneById(@Param('id', ParseIntPipe) id: number, @Req() request: RequestWithUser): Promise<OccasionEvent> {
    return this.occasionEventsService.findOneById(id, request.user)
  }

  @Put(':id')
  async updateOneById(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateEventDto: UpdateOccasionEventDto,
    @Req() request: RequestWithUser
  ): Promise<OccasionEvent> {
    return this.occasionEventsService.updateOneById(id, updateEventDto, request.user)
  }

  @Put(':id/process')
  async processEvent(
    @Param('id', ParseIntPipe) id: number,
    @Body() processEventDto: ProcessOccasionEventDto,
    @Req() request: RequestWithUser
  ): Promise<OccasionEvent> {
    return this.occasionEventsService.processEvent(id, processEventDto, request.user)
  }

  @Delete(':id')
  async removeOneById(@Param('id', ParseIntPipe) id: number, @Req() request: RequestWithUser): Promise<OccasionEvent> {
    return this.occasionEventsService.removeOneById(id, request.user)
  }
}
