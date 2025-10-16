import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common'
import { InjectRepository, InjectDataSource } from '@nestjs/typeorm'
import { Repository, DataSource } from 'typeorm'
import { SerializedUser } from '@app/auth'
import {
  addExpressions,
  ConditionType,
  Expression,
  getLogName,
  getQueryLimit,
  getQuerySort,
  getWhereQuery,
  logErrorMessage,
  makeDbRemoveRequest,
  makeDbRequest,
  makeDbRequestCount,
  makeDbSaveRequest,
  QueryOperator,
  SortDirections,
} from '@app/helpers'
import { CreateOccasionAttendeeDto } from './dtos/create-occasion-attendee.dto'
import { GetOccasionAttendeesDto, OccasionAttendeesCategoryTypes } from './dtos/get-occasion-attendees.dto'
import { UpdateOccasionAttendeeDto } from './dtos/update-occasion-attendee.dto'
import { OccasionAttendeesWithCountDto } from './dtos/occasion-attendees-with-count.dto'

import { getOccasionAttendeesQuery, getOccasionAttendeesCountQuery } from './queries/getOccasionAttendeesQuery'
import { OccasionAttendee } from './occasion-attendee.entity'

@Injectable()
export class OccasionAttendeesService {
  constructor(
    @InjectRepository(OccasionAttendee) private repo: Repository<OccasionAttendee>,
    @InjectDataSource() private readonly dataSource: DataSource
  ) {}

  private readonly logger = new Logger(OccasionAttendeesService.name)

  async createOne(attrs: CreateOccasionAttendeeDto, serializedUser: SerializedUser): Promise<OccasionAttendee> {
    try {
      const newOccasionAttendee = this.repo.create(attrs)
      newOccasionAttendee.createdBy = serializedUser.id

      const [savedOccasionAttendee] = await makeDbSaveRequest(this.repo, [newOccasionAttendee], this.logger, true)

      this.logger.log({ occasionAttendeeId: savedOccasionAttendee.id, attrs, serializedUser }, getLogName())
      return savedOccasionAttendee
    } catch (error) {
      logErrorMessage(this.logger, error.message, getLogName(), { attrs, serializedUser })
      throw new BadRequestException('Failed to create occasion attendee')
    }
  }

  async getOneById(id: number, orgIds: number[]): Promise<OccasionAttendee> {
    if (!id) {
      throw new BadRequestException('Id is not valid')
    }
    if (!orgIds?.length) {
      this.logger.error({ orgIds, errorMessage: 'Org ids were not provided' }, getLogName())
      throw new BadRequestException('Org ids were not provided')
    }

    const queryDto: GetOccasionAttendeesDto = {
      orgIds,
      limit: 1,
      offset: 0,
      expressions: [{ category: OccasionAttendeesCategoryTypes.occasionAttendeeId, operator: '=' as QueryOperator, value: id }],
      sortModel: [],
    }
    const result = await this.findMany(queryDto, false)

    if (result.totalCount === 0) {
      throw new NotFoundException('Occasion attendee not found')
    }
    return result.occasionAttendees[0]
  }

  async findMany(query: GetOccasionAttendeesDto, shouldReturnTotalCount = true): Promise<OccasionAttendeesWithCountDto> {
    const { orgIds, limit, offset, expressions, sortModel, searchText } = query
    if (!orgIds?.length) {
      this.logger.error({ errorMessage: 'org ids were not provided', query }, getLogName())
      return { totalCount: 0, occasionAttendees: [] }
    }

    const queryRunner = this.dataSource.createQueryRunner('slave')
    const finalSortModel =
      sortModel?.length > 0 ? sortModel : [{ field: '"occasion_attendee"."createdOn"', sort: SortDirections.DESC }]
    const orgsExpressions: Expression[] = [{ category: '"organization"."id"', operator: 'in' as QueryOperator, value: orgIds }]
    let expressionsWithOtherData = addExpressions(orgsExpressions, expressions, 'AND' as ConditionType)
    if (searchText && searchText.trim()) {
      const searchExpressions: Expression[] = [
        {
          category: '"occasion_attendee"."notes"',
          operator: 'contains' as QueryOperator,
          value: searchText,
          conditionType: 'OR',
        },
        {
          category: '"occasion_attendee"."status"',
          operator: 'contains' as QueryOperator,
          value: searchText,
          conditionType: 'OR',
        },
      ]
      expressionsWithOtherData = addExpressions(searchExpressions, expressionsWithOtherData, 'AND' as ConditionType)
    }

    const whereQuery = getWhereQuery(expressionsWithOtherData)
    const querySort = getQuerySort(finalSortModel)
    const queryLimit = getQueryLimit(limit, offset)

    const occasionAttendeesSQL = getOccasionAttendeesQuery(whereQuery.query, querySort, queryLimit)

    const promises = [makeDbRequest(queryRunner, occasionAttendeesSQL, whereQuery.params, this.logger)]

    if (shouldReturnTotalCount) {
      const occasionAttendeesCountSql = getOccasionAttendeesCountQuery(whereQuery.query)
      promises.push(makeDbRequestCount(queryRunner, occasionAttendeesCountSql, whereQuery.params, this.logger))
    }

    const [occasionAttendees, totalCount] = await Promise.all(promises)
    await queryRunner.release()

    return {
      occasionAttendees,
      totalCount: totalCount || occasionAttendees.length,
    }
  }

  async updateOneById(id: number, attrs: UpdateOccasionAttendeeDto, serializedUser: SerializedUser): Promise<OccasionAttendee> {
    const occasionAttendee = await this.getOneById(id, serializedUser.orgIds)

    if (!occasionAttendee) {
      throw new NotFoundException('Occasion attendee not found')
    }

    try {
      Object.assign(occasionAttendee, attrs)
      occasionAttendee.lastModifiedBy = serializedUser.id

      const [savedOccasionAttendee] = await makeDbSaveRequest(this.repo, [occasionAttendee], this.logger, true)

      this.logger.log({ occasionAttendeeId: savedOccasionAttendee.id, attrs, serializedUser }, getLogName())
      return savedOccasionAttendee
    } catch (error) {
      logErrorMessage(this.logger, error.message, getLogName(), { id, attrs, serializedUser })
      throw new BadRequestException('Failed to update occasion attendee')
    }
  }

  async removeOneById(id: number, serializedUser: SerializedUser): Promise<void> {
    const occasionAttendee = await this.getOneById(id, serializedUser.orgIds)

    if (!occasionAttendee) {
      throw new NotFoundException('Occasion attendee not found')
    }

    try {
      await makeDbRemoveRequest(this.repo, [occasionAttendee], this.logger)
      this.logger.log({ occasionAttendeeId: id, serializedUser }, getLogName())
    } catch (error) {
      logErrorMessage(this.logger, error.message, getLogName(), { id, serializedUser })
      throw new BadRequestException('Failed to remove occasion attendee')
    }
  }
}
