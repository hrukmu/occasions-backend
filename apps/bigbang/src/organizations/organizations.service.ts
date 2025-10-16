import { BadRequestException, forwardRef, Inject, Injectable, Logger, NotFoundException } from '@nestjs/common'
import { DataSource, Repository } from 'typeorm'
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm'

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
import { Organization } from './organization.entity'
import { CreateOrganizationDto } from './dtos/create-organization.dto'
import { GetOrganizationsDto } from './dtos/get-organizations.dto'
import { UpdateOrganizationDto } from './dtos/update-organization.dto'
import { OrgnizationsWithCountDto } from './dtos/organizations-with-count.dto'
import { UsersService } from '../users/users.service'
import { getOrganizationQuery, getOrganizationsCountQuery } from './queries/getOrganizationsQuery'

@Injectable()
export class OrganizationsService {
  constructor(
    @InjectRepository(Organization) private repo: Repository<Organization>,
    @InjectDataSource() private readonly dataSource: DataSource,
    @Inject(forwardRef(() => UsersService)) private usersService: UsersService
  ) {}

  private readonly logger = new Logger(OrganizationsService.name)

  async createOneAndAddCreatingUser(attrs: CreateOrganizationDto, creatingUser: SerializedUser): Promise<Organization> {
    const existingOrganizationTitle = await this.findOneByTitleGlobally(attrs.title)
    if (existingOrganizationTitle) {
      this.logger.log({ errorMessage: 'Another organization with title already exists', attrs }, getLogName())
      throw new BadRequestException(`Another organization with title: "${attrs.title}" already exists`)
    }
    const newOrganization = this.repo.create(attrs)
    newOrganization.createdBy = creatingUser.id
    const novaBotUser = this.usersService.getNovaBotUser()
    const orgFirstUser = await this.usersService.findOneById(creatingUser.id, creatingUser.orgIds)
    newOrganization.users = [orgFirstUser, novaBotUser]
    const [savedOrg] = await makeDbSaveRequest(this.repo, [newOrganization], this.logger)
    this.logger.log({ savedOrg, attrs, creatingUser }, getLogName())
    return savedOrg
  }

  async findOneById(id: number, orgIds: number[]): Promise<Organization> {
    if (!id) {
      throw new BadRequestException('Id is not valid')
    }
    if (!orgIds?.length) {
      this.logger.error({ orgIds, errorMessage: 'Org ids were not provided' }, getLogName())
      throw new BadRequestException('Org ids were not provided')
    }
    const orgsPayload = {
      limit: Number.MAX_SAFE_INTEGER,
      offset: 0,
      expressions: [{ category: 'organization.id', operator: 'equals' as QueryOperator, value: id }],
      sortModel: [],
      orgIds,
    }
    const organizationsData = await this.findMany(orgsPayload, false)
    const organizations = organizationsData.organizations || []
    if (organizations.length !== 1) {
      throw new NotFoundException('Organization was not found')
    }
    this.logger.log({ orgTitle: organizations[0].title, orgIds, id }, getLogName())
    return organizations[0]
  }

  async findOneByTitleGlobally(title: string): Promise<Organization> {
    if (!title) {
      throw new BadRequestException('Title is not provided')
    }
    const queryRunner = this.dataSource.createQueryRunner('slave')
    const expressions: Expression[] = [
      { category: 'LOWER("organization"."title")', operator: 'equals' as QueryOperator, value: title.toLowerCase() },
    ]
    const whereQuery = getWhereQuery(expressions)
    const orgsSQL = getOrganizationQuery(whereQuery.query, '', '')
    const orgs = await makeDbRequest(queryRunner, orgsSQL, whereQuery.params, this.logger)
    this.logger.log({ title, orgId: orgs[0]?.id || null }, getLogName())
    return orgs[0] || null
  }

  async findMany(query: GetOrganizationsDto, shouldReturnTotalCount = true): Promise<OrgnizationsWithCountDto> {
    const { orgIds, limit, offset, expressions, sortModel, searchText } = query
    if (!orgIds?.length) {
      this.logger.error({ errorMessage: 'org ids were not provided', query }, getLogName())
      return { totalCount: 0, organizations: [] }
    }
    const queryRunner = this.dataSource.createQueryRunner('slave')
    const orgsExpressions: Expression[] = [{ category: 'organization.id', operator: 'in' as QueryOperator, value: orgIds }]
    let expressionsWithOtherData = addExpressions(orgsExpressions, expressions, 'AND' as ConditionType)

    if (searchText) {
      const searchExpressions: Expression[] = [
        { category: '"organization"."title"', operator: 'contains' as QueryOperator, value: searchText, conditionType: 'OR' },
      ]
      expressionsWithOtherData = addExpressions(searchExpressions, expressionsWithOtherData, 'AND' as ConditionType)
    }

    if (!sortModel.length) {
      sortModel.push({ field: '"organization"."title"', sort: SortDirections.ASC })
    }
    const whereQuery = getWhereQuery(expressionsWithOtherData)
    const querySort = getQuerySort(sortModel)
    const queryLimit = getQueryLimit(limit, offset)
    const organizationsSQL = getOrganizationQuery(whereQuery.query, querySort, queryLimit)
    const promises = [makeDbRequest(queryRunner, organizationsSQL, whereQuery.params, this.logger)]
    if (shouldReturnTotalCount) {
      const orgsCountSql = getOrganizationsCountQuery(whereQuery.query)
      promises.push(makeDbRequestCount(queryRunner, orgsCountSql, whereQuery.params, this.logger))
    }
    const [organizations, totalCount] = await Promise.all(promises)
    return { organizations, totalCount: totalCount || 0 }
  }

  async findManyByIds(orgIds: number[]): Promise<Organization[]> {
    if (!orgIds?.length) {
      this.logger.error({ errorMessage: 'org ids were not provided', orgIds }, getLogName())
      return []
    }
    const orgsAttrs = {
      limit: Number.MAX_SAFE_INTEGER,
      offset: 0,
      expressions: [],
      sortModel: [],
      orgIds,
    }

    const { organizations } = await this.findMany(orgsAttrs, false)

    if (!organizations.length) {
      throw new NotFoundException('Organizations were not found')
    }
    this.logger.log({ numOrganizations: organizations.length, orgIds }, getLogName())
    return organizations
  }

  async updateOneById(id: number, attrs: UpdateOrganizationDto, modifyingUser: SerializedUser): Promise<Organization> {
    if (attrs.title) {
      const existingTitle = await this.findOneByTitleGlobally(attrs.title)
      if (existingTitle && existingTitle.id !== id) {
        throw new BadRequestException(`Organization with title "${attrs.title}" already exists`)
      }
    }
    const organization = await this.findOneById(id, modifyingUser.orgIds)
    Object.assign(organization, attrs)
    organization.lastModifiedBy = modifyingUser.id
    const [updatedOrg] = await makeDbSaveRequest(this.repo, [organization], this.logger)
    return updatedOrg
  }

  async removeOneById(id: number, orgIds: number[]): Promise<Organization> {
    if (!id) {
      throw new BadRequestException('Id is not valid')
    }
    if (!orgIds?.length) {
      this.logger.error({ orgIds, errorMessage: 'Org ids were not provided' }, getLogName())
      throw new BadRequestException('Org ids were not provided')
    }
    const organization = await this.findOneById(id, orgIds)
    if (!organization) {
      throw new NotFoundException('Organization was not found')
    }
    const [removedOrg] = await makeDbRemoveRequest(this.repo, [organization], this.logger)
    removedOrg.id = id
    return removedOrg
  }
}
