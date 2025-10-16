import { Transform, Type } from 'class-transformer'
import { IsOptional, IsArray, IsNumber, Min, IsInt, ArrayNotEmpty, ValidateNested, IsEnum, IsString } from 'class-validator'
import { Expression, SortItem, processStringArrayArgs, trimStringAndValidateNotEmpty } from '@app/helpers'

export class GetOccasionAttendeesDto {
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
  @Type(() => OccasionAttendeesSortItem)
  readonly sortModel: OccasionAttendeesSortItem[]

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => OccasionAttendeesExpression)
  readonly expressions: OccasionAttendeesExpression[]
}

export enum OccasionAttendeesCategoryTypes {
  occasionAttendeeId = '"occasion_attendee"."id"',
  occasionId = '"occasion_attendee"."occasionId"',
  userId = '"occasion_attendee"."userId"',
  status = '"occasion_attendee"."status"',
  notes = '"occasion_attendee"."notes"',
  respondedOn = '"occasion_attendee"."respondedOn"',
  createdBy = '"occasion_attendee"."createdBy"',
  createdOn = '"occasion_attendee"."createdOn"',
  lastModifiedBy = '"occasion_attendee"."lastModifiedBy"',
  lastModifiedOn = '"occasion_attendee"."lastModifiedOn"',
}

export class OccasionAttendeesExpression extends Expression {
  @IsEnum(OccasionAttendeesCategoryTypes, { message: 'Category is not valid' })
  category: OccasionAttendeesCategoryTypes
}

export class OccasionAttendeesSortItem extends SortItem {
  @IsEnum(OccasionAttendeesCategoryTypes, { message: 'Category is not valid' })
  category: OccasionAttendeesCategoryTypes
}
