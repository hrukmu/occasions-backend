import { Transform, Type } from 'class-transformer'
import { IsOptional, IsArray, IsNumber, Min, IsInt, ArrayNotEmpty, ValidateNested, IsEnum, IsString } from 'class-validator'
import { Expression, SortItem, processStringArrayArgs, trimStringAndValidateNotEmpty } from '@app/helpers'

export class GetOrganizationsDto {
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
  @Type(() => OrganizationsSortItem)
  readonly sortModel: OrganizationsSortItem[]

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => OrganizationsExpression)
  readonly expressions: OrganizationsExpression[]
}

export enum OrganizationsCategoryTypes {
  organizationId = '"organization"."id"',
  title = '"organization"."title"',
  websiteUrl = '"organization"."websiteUrl"',
  hqStreetAddressOne = '"organization"."hqStreetAddressOne"',
  hqStreetAddressTwo = '"organization"."hqStreetAddressTwo"',
  status = '"organization"."status"',
  hqPhoneNumber = '"organization"."hqPhoneNumber"',
  notes = '"organization"."notes"',
  description = '"organization"."description"',
  hqCity = '"organization"."hqCity"',
  hqProvince = '"organization"."hqProvince"',
  hqZipCode = '"organization"."hqZipCode"',
  hqCountry = '"organization"."hqCountry"',
  searchText = '"organization"."searchText"',
}

export class OrganizationsSortItem extends SortItem {
  @IsEnum(OrganizationsCategoryTypes, { message: 'invalid sort field' })
  field: string
}

export class OrganizationsExpression extends Expression {
  @IsOptional()
  @IsEnum(OrganizationsCategoryTypes, { message: 'invalid filter category' })
  category?: string | null | undefined
}
