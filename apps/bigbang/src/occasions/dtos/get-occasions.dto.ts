import { Transform, Type } from 'class-transformer'
import { IsOptional, IsArray, IsNumber, Min, IsInt, ArrayNotEmpty, ValidateNested, IsEnum, IsString } from 'class-validator'
import { Expression, SortItem, processStringArrayArgs, trimStringAndValidateNotEmpty } from '@app/helpers'

export class GetOccasionsDto {
  @IsArray({ message: 'Organization ids are not provided' })
  @ArrayNotEmpty()
  @IsInt({ each: true })
  @Transform(({ value }) => processStringArrayArgs(value))
  readonly orgIds: number[]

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

  @IsOptional()
  @IsString()
  @Transform(({ value }) => trimStringAndValidateNotEmpty(value, 'searchText'))
  readonly searchText?: string

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => OccasionsSortItem)
  readonly sortModel: OccasionsSortItem[]

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => OccasionsExpression)
  readonly expressions: OccasionsExpression[]
}

export enum OccasionsCategoryTypes {
  occasionId = '"occasion"."id"',
  title = '"occasion"."title"',
  description = '"occasion"."description"',
  severity = '"occasion"."severity"',
  status = '"occasion"."status"',
  source = '"occasion"."source"',
  priority = '"occasion"."priority"',
  occasionStartedOn = '"occasion"."occasionStartedOn"',
  occasionEndedOn = '"occasion"."occasionEndedOn"',
  occasionTypeId = '"occasion"."occasionTypeId"',
  createdBy = '"occasion"."createdBy"',
  createdOn = '"occasion"."createdOn"',
  lastModifiedBy = '"occasion"."lastModifiedBy"',
  lastModifiedOn = '"occasion"."lastModifiedOn"',
  searchText = '"occasion"."searchText"',
  occasionTypeName = '"occasion_type"."title"',
  organizationTitle = '"organization"."title"',
}

export class OccasionsSortItem extends SortItem {
  @IsEnum(OccasionsCategoryTypes, { message: 'invalid sort field' })
  field: string
}

export class OccasionsExpression extends Expression {
  @IsOptional()
  @IsEnum(OccasionsCategoryTypes, { message: 'invalid filter category' })
  category?: string | null | undefined
}
