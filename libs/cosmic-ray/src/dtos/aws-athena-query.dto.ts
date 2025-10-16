import { SerializedUser } from '@app/auth'
import { Expression, SortItem } from '@app/helpers'
import { QueryExecutionStatistics } from '@aws-sdk/client-athena'
import { Transform, Type } from 'class-transformer'
import { IsArray, IsBoolean, IsNumber, IsOptional, IsString, Min, ValidateNested } from 'class-validator'

export class GetQueryStatusDto {
  user: SerializedUser

  @IsString()
  queryExecutionId: string
}

export class GetQueryResultDto extends GetQueryStatusDto {
  @IsString()
  @IsOptional()
  nextToken?: string // The nextToken is available if the result exceeds 1,000 rows.
}

export class GetDownloadQueryResultDto extends GetQueryStatusDto {
  @IsString()
  outputBucketName: string

  @IsString()
  @IsOptional()
  viewName: string
}

export interface QueryStatusResultDto {
  queryExecutionId: string
  status: string
  progress: number
  reason?: string
  statistics?: QueryExecutionStatistics
}

export class GetExecuteQueryDataDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => Expression)
  readonly expressions?: Expression[]

  @IsString()
  readonly tableName: string

  @IsString()
  readonly outputBucketName: string

  @IsString()
  readonly databaseName: string

  @IsString()
  readonly queryWorkGroup: string

  @IsString()
  readonly catalogName: string

  @IsOptional()
  @Transform(({ value }) => parseInt(value))
  @IsNumber()
  @Min(1)
  readonly limit?: number = Number.MAX_SAFE_INTEGER

  @IsOptional()
  @Transform(({ value }) => parseInt(value))
  @IsNumber()
  @Min(0)
  readonly offset?: number = 0

  @IsArray()
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => SortItem)
  readonly sortModel?: SortItem[]

  @IsBoolean()
  @IsOptional()
  readonly isCountEnabled?: boolean
}

export class GetViewSchemaDto {
  @IsString()
  readonly viewName: string

  @IsString()
  readonly catalogName: string

  @IsString()
  readonly databaseName: string

  @IsString()
  readonly queryWorkGroup: string
}
