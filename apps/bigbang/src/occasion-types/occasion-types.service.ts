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
  AddOrgsToEntityDto,
  RemoveOrgFromEntityDto,
  validateUserHasAccessToAllOrgs,
} from '@app/helpers'
import { CreateOccasionTypeDto } from './dtos/create-occasion-type.dto'
import { GetOccasionTypesDto } from './dtos/get-occasion-types.dto'
import { UpdateOccasionTypeDto } from './dtos/update-occasion-type.dto'
import { OccasionTypesWithCountDto } from './dtos/occasion-types-with-count.dto'

import { getOccasionTypesQuery, getOccasionTypesCountQuery } from './queries/getOccasionTypesQuery'
import { addOrgsToOccasionTypeQuery, removeOrgFromOccasionTypeQuery } from './queries/occasionTypeOrgsQuery'
import { OccasionType } from './occasion-type.entity'
import { OrganizationsService } from '../organizations/organizations.service'

@Injectable()
export class OccasionTypesService {
  constructor(
    @InjectRepository(OccasionType) private repo: Repository<OccasionType>,
    private organizationsService: OrganizationsService,
    @InjectDataSource() private readonly dataSource: DataSource
  ) {}

  private readonly logger = new Logger(OccasionTypesService.name)

  async createOne(attrs: CreateOccasionTypeDto, serializedUser: SerializedUser): Promise<OccasionType> {
    try {
      const { orgIds, ...entityAttrs } = attrs
      const organizations = await this.organizationsService.findManyByIds(orgIds)

      const newOccasionType = this.repo.create(entityAttrs)
      newOccasionType.createdBy = serializedUser.id
      newOccasionType.organizations = organizations

      const [savedOccasionType] = await makeDbSaveRequest(this.repo, [newOccasionType], this.logger, true)

      this.logger.log({ occasionTypeId: savedOccasionType.id, attrs, serializedUser }, getLogName())
      return savedOccasionType
    } catch (error) {
      logErrorMessage(this.logger, error.message, getLogName(), { attrs, serializedUser })
      throw new BadRequestException('Failed to create occasion type')
    }
  }

  async getOneById(id: number, orgIds: number[]): Promise<OccasionType> {
    if (!id) {
      throw new BadRequestException('Id is not valid')
    }
    if (!orgIds?.length) {
      this.logger.error({ orgIds, errorMessage: 'Org ids were not provided' }, getLogName())
      throw new BadRequestException('Org ids were not provided')
    }

    const idExpression: Expression = { category: 'occasion_type.id', operator: '=' as QueryOperator, value: id }
    const queryDto: GetOccasionTypesDto = {
      orgIds,
      limit: 1,
      offset: 0,
      expressions: [idExpression],
      sortModel: [],
    }
    const result = await this.findMany(queryDto, false)
    if (result.occasionTypes?.length !== 1) {
      throw new NotFoundException('Occasion type was not found')
    }
    const occasionType = result.occasionTypes[0]
    this.logger.log({ occasionTypeId: id, occasionTypeName: occasionType.title, orgIds }, getLogName())
    return occasionType
  }

  async findMany(query: GetOccasionTypesDto, shouldReturnTotalCount = true): Promise<OccasionTypesWithCountDto> {
    const { orgIds, limit, offset, expressions, sortModel, searchText } = query
    if (!orgIds?.length) {
      this.logger.error({ errorMessage: 'org ids were not provided', query }, getLogName())
      return { totalCount: 0, occasionTypes: [] }
    }

    const queryRunner = this.dataSource.createQueryRunner('slave')
    const finalSortModel = sortModel?.length > 0 ? sortModel : [{ field: 'occasion_type."createdOn"', sort: SortDirections.DESC }]
    const orgsExpressions: Expression[] = [{ category: 'organization.id', operator: 'in' as QueryOperator, value: orgIds }]
    let expressionsWithOtherData = addExpressions(orgsExpressions, expressions, 'AND' as ConditionType)
    if (searchText && searchText.trim()) {
      const searchExpressions: Expression[] = [
        { category: '"occasion_type"."title"', operator: 'contains' as QueryOperator, value: searchText, conditionType: 'OR' },
        { category: '"occasion_type"."category"', operator: 'contains' as QueryOperator, value: searchText, conditionType: 'OR' },
      ]
      expressionsWithOtherData = addExpressions(searchExpressions, expressionsWithOtherData, 'AND' as ConditionType)
    }

    const whereQuery = getWhereQuery(expressionsWithOtherData)
    const querySort = getQuerySort(finalSortModel)
    const queryLimit = getQueryLimit(limit, offset)

    const occasionTypesSQL = getOccasionTypesQuery(whereQuery.query, querySort, queryLimit)

    const promises = [makeDbRequest(queryRunner, occasionTypesSQL, whereQuery.params, this.logger)]

    if (shouldReturnTotalCount) {
      const occasionTypesCountSql = getOccasionTypesCountQuery(whereQuery.query)
      promises.push(makeDbRequestCount(queryRunner, occasionTypesCountSql, whereQuery.params, this.logger))
    }

    const [occasionTypes, totalCount] = await Promise.all(promises)
    return { occasionTypes, totalCount: totalCount || 0 }
  }

  async updateOneById(id: number, attrs: UpdateOccasionTypeDto, serializedUser: SerializedUser): Promise<OccasionType> {
    if (!id) {
      throw new BadRequestException('Id is not provided')
    }

    const occasionType = await this.getOneById(id, serializedUser.orgIds)
    Object.assign(occasionType, { ...attrs, lastModifiedBy: serializedUser.id })
    const [updatedOccasionType] = await makeDbSaveRequest(this.repo, [occasionType], this.logger)

    this.logger.log({ occasionTypeId: id, attrs, serializedUser }, getLogName())
    return updatedOccasionType
  }

  async removeOneById(id: number, serializedUser: SerializedUser): Promise<OccasionType> {
    if (!id) {
      throw new BadRequestException('Occasion type id is not provided')
    }

    const occasionType = await this.getOneById(id, serializedUser.orgIds)
    const [removedOccasionType] = await makeDbRemoveRequest(this.repo, [occasionType], this.logger)
    removedOccasionType.id = id

    this.logger.log({ occasionTypeId: id, serializedUser }, getLogName())
    return removedOccasionType
  }

  async addOrgsToOccasionType(
    occasionTypeId: number,
    options: AddOrgsToEntityDto,
    modifyingUser: SerializedUser
  ): Promise<OccasionType> {
    if (!occasionTypeId) {
      throw new BadRequestException('Occasion type id is not provided')
    }
    if (!options.orgIds?.length) {
      throw new BadRequestException('Organization ids are not provided')
    }
    validateUserHasAccessToAllOrgs(modifyingUser, options.orgIds, this.logger)
    await this.getOneById(occasionTypeId, modifyingUser.orgIds) // ensure user has access to occasion type
    const queryRunner = this.dataSource.createQueryRunner('master')
    const addOrgsSQL = addOrgsToOccasionTypeQuery(options.orgIds.length)
    await makeDbRequest(queryRunner, addOrgsSQL, [occasionTypeId, ...options.orgIds], this.logger)
    const updatedOccasionType = await this.getOneById(occasionTypeId, modifyingUser.orgIds)
    this.logger.log({ occasionTypeId, modifyingUser, options }, getLogName())
    return updatedOccasionType
  }

  async removeOrgFromOccasionType(
    occasionTypeId: number,
    options: RemoveOrgFromEntityDto,
    modifyingUser: SerializedUser
  ): Promise<OccasionType> {
    if (!occasionTypeId) {
      throw new BadRequestException('Occasion type id is not provided')
    }
    if (!options.orgId) {
      throw new BadRequestException('Organization id is not provided')
    }
    validateUserHasAccessToAllOrgs(modifyingUser, [options.orgId], this.logger)
    const occasionType = await this.getOneById(occasionTypeId, modifyingUser.orgIds) // ensure user has access to occasion type
    if (occasionType.organizations.length <= 1) {
      throw new BadRequestException('Cannot remove the last organization from occasion type')
    }
    const queryRunner = this.dataSource.createQueryRunner('master')
    const removeOrgSQL = removeOrgFromOccasionTypeQuery()
    await makeDbRequest(queryRunner, removeOrgSQL, [occasionTypeId, options.orgId], this.logger)
    const updatedOccasionType = await this.getOneById(occasionTypeId, modifyingUser.orgIds)
    this.logger.log({ occasionTypeId, modifyingUser, options }, getLogName())
    return updatedOccasionType
  }
}
