import { IsString, IsOptional, IsArray, IsNumber, IsDateString, ArrayNotEmpty, IsEnum } from 'class-validator'
import { Transform } from 'class-transformer'
import { trimStringAndValidateNotEmpty } from '@app/helpers'

export enum OccasionStatus {
  ACTIVE = 'Active',
  INACTIVE = 'Inactive',
}

export class CreateOccasionDto {
  @IsString()
  @Transform(({ value }) => trimStringAndValidateNotEmpty(value, 'title'))
  title: string

  @IsString()
  @IsOptional()
  @Transform(({ value }) => trimStringAndValidateNotEmpty(value, 'description'))
  description?: string

  @IsString()
  @IsOptional()
  @Transform(({ value }) => trimStringAndValidateNotEmpty(value, 'Address Name'))
  addressName?: string

  @IsString()
  @IsOptional()
  @Transform(({ value }) => trimStringAndValidateNotEmpty(value, 'Address Street One'))
  addressStreetOne?: string

  @IsString()
  @IsOptional()
  @Transform(({ value }) => trimStringAndValidateNotEmpty(value, 'Address Street Two'))
  addressStreetTwo?: string

  @IsString()
  @IsOptional()
  @Transform(({ value }) => trimStringAndValidateNotEmpty(value, 'Address City'))
  addressCity?: string

  @IsString()
  @IsOptional()
  @Transform(({ value }) => trimStringAndValidateNotEmpty(value, 'Address State'))
  addressState?: string

  @IsString()
  @IsOptional()
  @Transform(({ value }) => trimStringAndValidateNotEmpty(value, 'Address Zip'))
  addressZip?: string

  @IsString()
  @IsOptional()
  @Transform(({ value }) => trimStringAndValidateNotEmpty(value, 'Address Country'))
  addressCountry?: string

  @IsString()
  @IsOptional()
  @Transform(({ value }) => trimStringAndValidateNotEmpty(value, 'Phone Number'))
  phoneNumber?: string

  @IsString()
  @IsEnum(OccasionStatus)
  status: OccasionStatus

  @IsArray()
  @ArrayNotEmpty()
  @IsNumber({}, { each: true })
  orgIds: number[]

  @IsDateString()
  @IsOptional()
  scheduledStartOn?: string | null

  @IsDateString()
  @IsOptional()
  scheduledEndOn?: string | null

  @IsNumber()
  @IsOptional()
  occasionTypeId?: number
}
