import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common'
import {
  checkFileExists,
  combineQueryWithParams,
  generatePresignedUrl,
  getLogName,
  getQueryLimit,
  getQuerySort,
  getWhereQueryForAwsAthena,
  logErrorMessage,
} from '@app/helpers'
import {
  AthenaClient,
  GetQueryExecutionCommand,
  GetQueryResultsCommand,
  GetTableMetadataCommand,
  StartQueryExecutionCommand,
} from '@aws-sdk/client-athena'
import {
  GetDownloadQueryResultDto,
  GetExecuteQueryDataDto,
  GetQueryResultDto,
  GetQueryStatusDto,
  GetViewSchemaDto,
  QueryStatusResultDto,
} from './dtos/aws-athena-query.dto'
import { getCountQuery, getDataQuery } from './queries/aws-athena'

@Injectable()
export class CosmicRayService {
  constructor(private readonly athenaClient: AthenaClient) {}

  private readonly logger = new Logger(CosmicRayService.name)

  async startAwsAthenaQueryExecution(
    databaseName: string,
    workGroup: string,
    catalogName: string,
    outputBucketName: string,
    query: string
  ) {
    this.logger.log({ query, outputBucketName, databaseName }, getLogName())

    try {
      const command = new StartQueryExecutionCommand({
        QueryString: query,
        QueryExecutionContext: { Database: databaseName, Catalog: catalogName },
        ResultConfiguration: {
          OutputLocation: `s3://${outputBucketName}`,
        },
        WorkGroup: workGroup,
      })
      const { QueryExecutionId } = await this.athenaClient.send(command)

      this.logger.log({ QueryExecutionId, query }, getLogName())
      return QueryExecutionId
    } catch (error) {
      logErrorMessage(error, this.logger, getLogName(), {
        query,
        databaseName,
        workGroup,
        catalogName,
        outputBucketName,
      })
      throw new BadRequestException('Unable to execute query')
    }
  }

  async getQueryStatusByExecutionId(queryStatusDto: GetQueryStatusDto): Promise<QueryStatusResultDto> {
    const { queryExecutionId } = queryStatusDto
    try {
      const command = new GetQueryExecutionCommand({ QueryExecutionId: queryExecutionId })
      const { QueryExecution } = await this.athenaClient.send(command)
      const status = QueryExecution?.Status?.State
      const statistics = QueryExecution.Statistics

      if (!status) {
        throw new BadRequestException(`No status available for query ${queryExecutionId}`)
      }

      if (status === 'FAILED' || status === 'CANCELLED') {
        const reason = QueryExecution?.Status?.StateChangeReason
        this.logger.log({ queryExecutionId, status, reason, novaMsg: 'query cancelled or failed' }, getLogName())
        return { queryExecutionId, status, progress: 100, reason }
      }

      // Estimate progress
      let progress = 0
      if (status === 'QUEUED') {
        progress = 25
      }
      if (status === 'RUNNING') {
        if (statistics?.ServicePreProcessingTimeInMillis) {
          progress = 50
        }
        if (statistics?.EngineExecutionTimeInMillis) {
          progress = 75
        }
      }
      if (status === 'SUCCEEDED') {
        progress = 100
      }

      this.logger.log(
        { queryExecutionId, status: QueryExecution.Status, progress, statistics: QueryExecution.Statistics },
        getLogName()
      )
      return { queryExecutionId, status, progress, statistics: QueryExecution.Statistics }
    } catch (error) {
      logErrorMessage(error, this.logger, getLogName(), queryStatusDto)
      throw new BadRequestException('Unable to get query status')
    }
  }

  async getQueryResultByExecutionId(payload: GetQueryResultDto) {
    const { queryExecutionId, nextToken } = payload
    try {
      let attrs = { QueryExecutionId: queryExecutionId, NextToken: undefined }
      if (nextToken) {
        attrs = { ...attrs, NextToken: nextToken }
      }
      const command = new GetQueryResultsCommand(attrs)
      const { ResultSet, NextToken } = await this.athenaClient.send(command)
      return { rows: ResultSet.Rows, nextToken: NextToken }
    } catch (error) {
      logErrorMessage(error, this.logger, getLogName(), payload)
      throw new BadRequestException('Unable to get query result')
    }
  }

  async executeQueryData(body: GetExecuteQueryDataDto) {
    const {
      expressions,
      tableName,
      sortModel,
      limit,
      offset,
      isCountEnabled,
      outputBucketName,
      databaseName,
      catalogName,
      queryWorkGroup,
    } = body

    const { query, params } = getWhereQueryForAwsAthena(expressions)
    const whereQuery = combineQueryWithParams(query, params)
    const querySort = getQuerySort(sortModel)
    const queryLimit = getQueryLimit(limit, offset)

    const dataQuery = getDataQuery(databaseName, tableName, whereQuery, querySort, queryLimit)

    const dataQueryExecutionId = await this.startAwsAthenaQueryExecution(
      databaseName,
      queryWorkGroup,
      catalogName,
      outputBucketName,
      dataQuery
    )
    let countQueryExecutionId: string | null = null

    if (isCountEnabled) {
      const countQuery = getCountQuery(databaseName, tableName, whereQuery)
      countQueryExecutionId = await this.startAwsAthenaQueryExecution(
        databaseName,
        queryWorkGroup,
        catalogName,
        outputBucketName,
        countQuery
      )
    }

    return { dataQueryExecutionId, countQueryExecutionId }
  }

  async getViewSchema(body: GetViewSchemaDto) {
    try {
      const { viewName, catalogName, databaseName, queryWorkGroup } = body

      const command = new GetTableMetadataCommand({
        CatalogName: catalogName,
        DatabaseName: databaseName,
        WorkGroup: queryWorkGroup,
        TableName: viewName,
      })

      const { TableMetadata } = await this.athenaClient.send(command)

      this.logger.log({ ViewMetadata: TableMetadata }, getLogName())
      return TableMetadata
    } catch (error) {
      logErrorMessage(error, this.logger, getLogName(), body)
      throw new BadRequestException('Unable to get view schema')
    }
  }

  async downloadQueryResultAsCsv(body: GetDownloadQueryResultDto) {
    try {
      const { queryExecutionId, outputBucketName, viewName } = body
      if (!queryExecutionId) {
        throw new BadRequestException('Query execution ID is required')
      }
      const key = `${queryExecutionId}.csv`
      const exists = await checkFileExists(outputBucketName, key, this.logger)

      if (!exists) {
        throw new NotFoundException(`Query results not found: ${key}`)
      }
      const desiredFilename = viewName ? `${viewName}.csv` : 'novaOps_csv_result.csv'
      const payload = { privateBucketName: outputBucketName, key, expiresInSeconds: 300, desiredFilename }
      const fileUrl = await generatePresignedUrl(payload, this.logger)
      this.logger.log({ body, payload, fileUrl }, getLogName())
      return fileUrl
    } catch (e) {
      logErrorMessage(e, this.logger, getLogName(), body)
      throw new BadRequestException('Unable to get file url')
    }
  }
}
