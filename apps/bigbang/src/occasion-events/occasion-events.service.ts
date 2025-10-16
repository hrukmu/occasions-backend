import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common'
import { InjectRepository, InjectDataSource } from '@nestjs/typeorm'
import { Repository, DataSource } from 'typeorm'
import { SerializedUser } from '@app/auth'
import {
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
  SortDirections,
} from '@app/helpers'
import { CreateOccasionEventDto } from './dtos/create-occasion-event.dto'
import { GetOccasionEventsDto } from './dtos/get-occasion-events.dto'
import { UpdateOccasionEventDto } from './dtos/update-occasion-event.dto'
import { ProcessOccasionEventDto } from './dtos/process-occasion-event.dto'
import { OccasionEventsWithCountDto } from './dtos/occasion-events-with-count.dto'
import { OccasionEvent } from './occasion-event.entity'
import { getOccasionEventsQuery, getOccasionEventsCountQuery } from './queries/getOccasionEventsQuery'
import { OccasionsService } from '../occasions/occasions.service'

@Injectable()
export class OccasionEventsService {
  constructor(
    @InjectRepository(OccasionEvent) private repo: Repository<OccasionEvent>,
    private occasionsService: OccasionsService,
    @InjectDataSource() private readonly dataSource: DataSource
  ) {}

  private readonly logger = new Logger(OccasionEventsService.name)

  async createOne(attrs: CreateOccasionEventDto, creatingUser: SerializedUser): Promise<OccasionEvent> {
    try {
      const { occasionId, initiatorId, targetUserId, relatedEventId, eventTimestamp, ...entityAttrs } = attrs

      // Verify the user has access to the occasion
      await this.occasionsService.findOneById(occasionId, creatingUser)

      const newEvent = this.repo.create(entityAttrs)
      newEvent.createdBy = creatingUser.id
      newEvent.occasion = { id: occasionId } as any

      if (initiatorId) {
        newEvent.initiator = { id: initiatorId } as any
      }

      if (targetUserId) {
        newEvent.targetUser = { id: targetUserId } as any
      }

      if (relatedEventId) {
        newEvent.relatedEvent = { id: relatedEventId } as any
      }

      if (eventTimestamp) {
        newEvent.eventTimestamp = new Date(eventTimestamp)
      }

      const [savedEvent] = await makeDbSaveRequest(this.repo, [newEvent], this.logger, true)

      this.logger.log({ eventId: savedEvent.id, attrs, creatingUser }, getLogName())
      return savedEvent
    } catch (error) {
      this.logger.error({ error, attrs, creatingUser }, getLogName())
      throw error
    }
  }

  async findOneById(id: number, serializedUser: SerializedUser): Promise<OccasionEvent> {
    if (!id) {
      throw new BadRequestException('Id is not valid')
    }
    if (!serializedUser.orgIds?.length) {
      this.logger.error({ orgIds: serializedUser.orgIds, errorMessage: 'Org ids were not provided' }, getLogName())
      throw new BadRequestException('Org ids were not provided')
    }

    const expressions: Expression[] = [
      { category: '"event".id', operator: 'equals' as QueryOperator, value: id, conditionType: 'AND' },
    ]
    const payload = { orgIds: serializedUser.orgIds, expressions, limit: 1, offset: 0, sortModel: [] } as GetOccasionEventsDto
    const { events } = await this.findMany(payload, false)

    if (events.length !== 1) {
      throw new NotFoundException('Event was not found')
    }
    this.logger.log({ eventId: id, orgIds: serializedUser.orgIds }, getLogName())
    return events[0]
  }

  async findMany(query: GetOccasionEventsDto, shouldReturnTotalCount = true): Promise<OccasionEventsWithCountDto> {
    const { orgIds, expressions, sortModel, limit, offset } = query
    if (!orgIds?.length) {
      this.logger.error({ errorMessage: 'org ids were not provided', query }, getLogName())
      return { totalCount: 0, events: [] }
    }

    const queryRunner = this.dataSource.createQueryRunner('slave')
    const orgsExpressions: Expression[] = [{ category: 'organization.id', operator: 'in' as QueryOperator, value: orgIds }]
    const expressionsWithOrgs = expressions ? [...orgsExpressions, ...expressions] : orgsExpressions

    const finalSortModel =
      sortModel && sortModel.length > 0 ? sortModel : [{ field: '"event"."createdOn"', sort: SortDirections.DESC }]

    const whereQuery = getWhereQuery(expressionsWithOrgs)
    const querySort = getQuerySort(finalSortModel)
    const queryLimit = getQueryLimit(limit, offset)

    const eventsSQL = getOccasionEventsQuery(whereQuery.query, querySort, queryLimit)

    const promises = [makeDbRequest(queryRunner, eventsSQL, whereQuery.params, this.logger)]

    if (shouldReturnTotalCount) {
      const eventsCountSql = getOccasionEventsCountQuery(whereQuery.query)
      promises.push(makeDbRequestCount(queryRunner, eventsCountSql, whereQuery.params, this.logger))
    }

    const [events, totalCount] = await Promise.all(promises)
    return { events, totalCount: totalCount || 0 }
  }

  async findManyByOccasionId(occasionId: number, serializedUser: SerializedUser): Promise<OccasionEvent[]> {
    // Verify the user has access to the occasion
    await this.occasionsService.findOneById(occasionId, serializedUser)

    const expressions: Expression[] = [
      { category: '"event"."occasionId"', operator: 'equals' as QueryOperator, value: occasionId, conditionType: 'AND' },
    ]
    const payload = {
      orgIds: serializedUser.orgIds,
      expressions,
      limit: Number.MAX_SAFE_INTEGER,
      offset: 0,
      sortModel: [],
    } as GetOccasionEventsDto
    const { events } = await this.findMany(payload, false)

    this.logger.log({ occasionId, eventCount: events.length, orgIds: serializedUser.orgIds }, getLogName())
    return events
  }

  async updateOneById(id: number, attrs: UpdateOccasionEventDto, serializedUser: SerializedUser): Promise<OccasionEvent> {
    const existingEvent = await this.findOneById(id, serializedUser)

    const { initiatorId, targetUserId, relatedEventId, eventTimestamp, ...updateAttrs } = attrs

    Object.assign(existingEvent, updateAttrs)
    existingEvent.lastModifiedBy = serializedUser.id

    if (initiatorId !== undefined) {
      existingEvent.initiator = initiatorId ? ({ id: initiatorId } as any) : null
    }

    if (targetUserId !== undefined) {
      existingEvent.targetUser = targetUserId ? ({ id: targetUserId } as any) : null
    }

    if (relatedEventId !== undefined) {
      existingEvent.relatedEvent = relatedEventId ? ({ id: relatedEventId } as any) : null
    }

    if (eventTimestamp !== undefined) {
      existingEvent.eventTimestamp = eventTimestamp ? new Date(eventTimestamp) : null
    }

    const [updatedEvent] = await makeDbSaveRequest(this.repo, [existingEvent], this.logger, false)

    this.logger.log({ eventId: id, attrs, serializedUser }, getLogName())
    return updatedEvent
  }

  async processEvent(id: number, processDto: ProcessOccasionEventDto, serializedUser: SerializedUser): Promise<OccasionEvent> {
    const existingEvent = await this.findOneById(id, serializedUser)

    existingEvent.status = processDto.status
    existingEvent.processedBy = serializedUser.id
    existingEvent.processedTimestamp = new Date()
    existingEvent.lastModifiedBy = serializedUser.id

    if (processDto.notes) {
      existingEvent.notes = processDto.notes
    }

    const [updatedEvent] = await makeDbSaveRequest(this.repo, [existingEvent], this.logger, false)

    this.logger.log({ eventId: id, processDto, serializedUser }, getLogName())
    return updatedEvent
  }

  async removeOneById(id: number, serializedUser: SerializedUser): Promise<OccasionEvent> {
    const existingEvent = await this.findOneById(id, serializedUser)

    const [removedEvent] = await makeDbRemoveRequest(this.repo, [existingEvent], this.logger)

    this.logger.log({ eventId: id, serializedUser }, getLogName())
    return removedEvent
  }
}
