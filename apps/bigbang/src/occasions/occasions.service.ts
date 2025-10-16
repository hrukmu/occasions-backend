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
  makeDbRemoveRequest,
  makeDbRequest,
  makeDbRequestCount,
  makeDbSaveRequest,
  QueryOperator,
  SortDirections,
} from '@app/helpers'
import { CreateOccasionDto } from './dtos/create-occasion.dto'
import { GetOccasionsDto } from './dtos/get-occasions.dto'
import { UpdateOccasionDto } from './dtos/update-occasion.dto'
import { OccasionsWithCountDto } from './dtos/occasions-with-count.dto'
import { Occasion as OccasionEntity } from './occasion.entity'
import { OccasionType } from '../occasion-types/occasion-type.entity'
import { getOccasionsDatagridQuery, getOccasionsCountQuery } from './queries/getOccasionsQuery'
import { OrganizationsService } from '../organizations/organizations.service'
import { OccasionTypesService } from '../occasion-types/occasion-types.service'

@Injectable()
export class OccasionsService {
  constructor(
    @InjectRepository(OccasionEntity) private repo: Repository<OccasionEntity>,
    @InjectRepository(OccasionType) private occasionTypeRepo: Repository<OccasionType>,
    private organizationsService: OrganizationsService,
    private occasionTypesService: OccasionTypesService,
    @InjectDataSource() private readonly dataSource: DataSource
  ) {}

  private readonly logger = new Logger(OccasionsService.name)

  async createOne(attrs: CreateOccasionDto, creatingUser: SerializedUser): Promise<OccasionEntity> {
    try {
      const { orgIds, occasionTypeId, ...entityAttrs } = attrs
      const organizations = await this.organizationsService.findManyByIds(orgIds)

      const newOccasion = this.repo.create(entityAttrs)
      newOccasion.createdBy = creatingUser.id
      newOccasion.organizations = organizations

      if (occasionTypeId) {
        const occasionType = await this.occasionTypesService.getOneById(occasionTypeId, creatingUser.orgIds)
        newOccasion.occasionType = occasionType
      }

      const [savedOccasion] = await makeDbSaveRequest(this.repo, [newOccasion], this.logger, true)

      this.logger.log({ occasionId: savedOccasion.id, attrs, creatingUser }, getLogName())
      return savedOccasion
    } catch (error) {
      this.logger.error({ error: error.message, attrs, creatingUser }, getLogName())
      throw new BadRequestException('Failed to create occasion')
    }
  }

  async findOneById(id: number, serializedUser: SerializedUser): Promise<OccasionEntity> {
    if (!id) {
      throw new BadRequestException('Id is not valid')
    }
    if (!serializedUser.orgIds?.length) {
      this.logger.error({ orgIds: serializedUser.orgIds, errorMessage: 'Org ids were not provided' }, getLogName())
      throw new BadRequestException('Org ids were not provided')
    }

    const expressions: Expression[] = [
      { category: 'organization.id', operator: 'in' as QueryOperator, value: serializedUser.orgIds },
      { category: '"occasion".id', operator: 'equals' as QueryOperator, value: id, conditionType: 'AND' },
    ]
    const payload = { orgIds: serializedUser.orgIds, expressions, limit: 1, offset: 0, sortModel: [] }
    const { occasions } = await this.findMany(payload, false)
    if (occasions.length !== 1) {
      throw new NotFoundException('Occasion was not found')
    }
    this.logger.log({ occasionId: id, orgIds: serializedUser.orgIds }, getLogName())
    return occasions[0]
  }

  async findMany(query: GetOccasionsDto, shouldReturnTotalCount = true): Promise<OccasionsWithCountDto> {
    const { orgIds, limit, offset, expressions, sortModel, searchText } = query
    if (!orgIds?.length) {
      this.logger.error({ errorMessage: 'org ids were not provided', query }, getLogName())
      return { totalCount: 0, occasions: [] }
    }

    const queryRunner = this.dataSource.createQueryRunner('slave')
    const orgsExpressions: Expression[] = [{ category: 'organization.id', operator: 'in' as QueryOperator, value: orgIds }]
    let expressionsWithOtherData = addExpressions(orgsExpressions, expressions, 'AND' as ConditionType)
    if (searchText) {
      const searchExpressions: Expression[] = [
        { category: '"occasion"."title"', operator: 'contains' as QueryOperator, value: searchText, conditionType: 'OR' },
        { category: '"occasionType"."title"', operator: 'contains' as QueryOperator, value: searchText, conditionType: 'OR' },
      ]
      expressionsWithOtherData = addExpressions(searchExpressions, expressionsWithOtherData, 'AND' as ConditionType)
    }

    const finalSortModel =
      sortModel && sortModel.length > 0 ? sortModel : [{ field: 'occasion."createdOn"', sort: SortDirections.DESC }]

    const whereQuery = getWhereQuery(expressionsWithOtherData)
    const querySort = getQuerySort(finalSortModel)
    const queryLimit = getQueryLimit(limit, offset)

    const occasionsSQL = getOccasionsDatagridQuery(whereQuery.query, querySort, queryLimit)

    const promises = [makeDbRequest(queryRunner, occasionsSQL, whereQuery.params, this.logger)]

    if (shouldReturnTotalCount) {
      const occasionsCountSql = getOccasionsCountQuery(whereQuery.query)
      promises.push(makeDbRequestCount(queryRunner, occasionsCountSql, whereQuery.params, this.logger))
    }

    const [occasions, totalCount] = await Promise.all(promises)
    return { occasions, totalCount: totalCount || 0 }
  }

  async updateOneById(id: number, attrs: UpdateOccasionDto, serializedUser: SerializedUser): Promise<OccasionEntity> {
    if (!id) {
      throw new BadRequestException('Id is not provided')
    }

    const occasion = await this.findOneById(id, serializedUser)

    if (attrs.occasionTypeId !== undefined) {
      if (attrs.occasionTypeId && attrs.occasionTypeId !== occasion.occasion_type_id) {
        const occasionType = await this.occasionTypesService.getOneById(attrs.occasionTypeId, serializedUser.orgIds)
        occasion.occasionType = occasionType
      }
    } else {
      occasion.occasionType = null
    }

    // assignee update logic removed

    Object.assign(occasion, attrs)
    occasion.lastModifiedBy = serializedUser.id

    const [updatedOccasion] = await makeDbSaveRequest(this.repo, [occasion], this.logger)

    this.logger.log({ occasionId: id, attrs, serializedUser }, getLogName())
    return updatedOccasion
  }

  async removeOneById(id: number, serializedUser: SerializedUser): Promise<OccasionEntity> {
    if (!id) {
      throw new BadRequestException('Occasion id is not provided')
    }

    const occasion = await this.findOneById(id, serializedUser)

    const [removedOccasion] = await makeDbRemoveRequest(this.repo, [occasion], this.logger)
    removedOccasion.id = id

    this.logger.log({ occasionId: id, serializedUser }, getLogName())
    return removedOccasion
  }
}
