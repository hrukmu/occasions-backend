import { Transform, Type } from 'class-transformer'
import { IsOptional, IsArray, IsNumber, Min, IsInt, ArrayNotEmpty, ValidateNested, IsEnum, IsString } from 'class-validator'
import { Expression, SortItem, processStringArrayArgs, trimStringAndValidateNotEmpty } from '@app/helpers'

export class GetOccasionTypesDto {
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
  @Type(() => OccasionTypesSortItem)
  readonly sortModel: OccasionTypesSortItem[]

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => OccasionTypesExpression)
  readonly expressions: OccasionTypesExpression[]
}

export enum OccasionTypesCategoryTypes {
  occasionTypeId = '"occasion_type"."id"',
  title = '"occasion_type"."title"',
  description = '"occasion_type"."description"',
  category = '"occasion_type"."category"',
  severity = '"occasion_type"."severity"',
  priority = '"occasion_type"."priority"',
  createdBy = '"occasion_type"."createdBy"',
  createdOn = '"occasion_type"."createdOn"',
  lastModifiedBy = '"occasion_type"."lastModifiedBy"',
  lastModifiedOn = '"occasion_type"."lastModifiedOn"',
  searchText = '"occasion_type"."searchText"',
  organizationTitle = '"organization"."title"',
}

export class OccasionTypesSortItem extends SortItem {
  @IsEnum(OccasionTypesCategoryTypes, { message: 'invalid sort field' })
  field: string
}

export class OccasionTypesExpression extends Expression {
  @IsOptional()
  @IsEnum(OccasionTypesCategoryTypes, { message: 'invalid filter category' })
  category?: string | null | undefined
}
