import { IsString, IsOptional, IsArray, IsNumber, ArrayNotEmpty } from 'class-validator'
import { Transform } from 'class-transformer'
import { trimStringAndValidateNotEmpty } from '@app/helpers'

export class CreateOccasionTypeDto {
  @IsString()
  @Transform(({ value }) => trimStringAndValidateNotEmpty(value, 'title'))
  title: string

  @IsString()
  @IsOptional()
  @Transform(({ value }) => trimStringAndValidateNotEmpty(value, 'description'))
  description?: string

  @IsString()
  @IsOptional()
  @Transform(({ value }) => trimStringAndValidateNotEmpty(value, 'category'))
  category?: string

  @IsString()
  @IsOptional()
  @Transform(({ value }) => trimStringAndValidateNotEmpty(value, 'severity'))
  severity?: string

  @IsString()
  @IsOptional()
  @Transform(({ value }) => trimStringAndValidateNotEmpty(value, 'priority'))
  priority?: string

  @IsArray()
  @ArrayNotEmpty()
  @IsNumber({}, { each: true })
  orgIds: number[]
}
