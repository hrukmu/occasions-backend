import { Transform, Type } from 'class-transformer'
import { IsOptional, IsArray, IsNumber, Min, IsInt, ArrayNotEmpty, ValidateNested, IsEnum, IsString } from 'class-validator'
import { Expression, SortItem, processStringArrayArgs, trimStringAndValidateNotEmpty } from '@app/helpers'

export class GetOccasionEventsDto {
  @IsInt()
  @Min(0)
  @IsOptional()
  limit?: number

  @IsInt()
  @Min(0)
  @IsOptional()
  offset?: number

  @IsArray()
  @ArrayNotEmpty()
  @IsNumber({}, { each: true })
  @Transform(({ value }) => processStringArrayArgs(value))
  orgIds: number[]

  @IsOptional()
  @IsArray()
  @ArrayNotEmpty()
  @ValidateNested({ each: true })
  @Type(() => OccasionEventsSortItem)
  sortModel?: OccasionEventsSortItem[]

  @IsArray()
  @ArrayNotEmpty()
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => OccasionEventsExpression)
  readonly expressions: OccasionEventsExpression[]
}

export enum OccasionEventsCategoryTypes {
  eventId = '"event"."id"',
  occasionId = '"event"."occasionId"',
  eventType = '"event"."eventType"',
  status = '"event"."status"',
  title = '"event"."title"',
  description = '"event"."description"',
  amount = '"event"."amount"',
  currency = '"event"."currency"',
  eventTimestamp = '"event"."eventTimestamp"',
  processedTimestamp = '"event"."processedTimestamp"',
  processedBy = '"event"."processedBy"',
  initiatorId = '"event"."initiatorId"',
  targetUserId = '"event"."targetUserId"',
  relatedEventId = '"event"."relatedEventId"',
  createdBy = '"event"."createdBy"',
  createdOn = '"event"."createdOn"',
  lastModifiedBy = '"event"."lastModifiedBy"',
  lastModifiedOn = '"event"."lastModifiedOn"',
  occasionTitle = '"occasion"."title"',
  initiatorEmail = '"initiator"."email"',
  targetUserEmail = '"targetUser"."email"',
}

export class OccasionEventsSortItem extends SortItem {
  @IsEnum(OccasionEventsCategoryTypes)
  @IsString()
  @Transform(({ value }) => trimStringAndValidateNotEmpty(value, 'category'))
  category: OccasionEventsCategoryTypes
}

export class OccasionEventsExpression extends Expression {
  @IsEnum(OccasionEventsCategoryTypes)
  @IsString()
  @Transform(({ value }) => trimStringAndValidateNotEmpty(value, 'category'))
  category: OccasionEventsCategoryTypes
}
