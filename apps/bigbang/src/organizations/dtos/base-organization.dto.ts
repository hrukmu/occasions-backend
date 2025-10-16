import { IsOptional, IsString } from 'class-validator'
import { Transform } from 'class-transformer'
import { formatAddressState, trimStringAndValidateNotEmpty } from '@app/helpers'

export class BaseOrganizationDto {
  @IsString()
  @IsOptional()
  @Transform(({ value }) => trimStringAndValidateNotEmpty(value, 'description'))
  readonly description?: string

  @IsString()
  @IsOptional()
  @Transform(({ value }) => trimStringAndValidateNotEmpty(value, 'notes'))
  readonly notes?: string

  @IsString()
  @IsOptional()
  @Transform(({ value }) => trimStringAndValidateNotEmpty(value, 'websiteUrl'))
  readonly websiteUrl?: string

  @IsString()
  @IsOptional()
  @Transform(({ value }) => trimStringAndValidateNotEmpty(value, 'hqStreetAddressOne'))
  readonly hqStreetAddressOne?: string

  @IsString()
  @IsOptional()
  @Transform(({ value }) => trimStringAndValidateNotEmpty(value, 'hqStreetAddressTwo'))
  readonly hqStreetAddressTwo?: string

  @IsString()
  @IsOptional()
  @Transform(({ value }) => trimStringAndValidateNotEmpty(value, 'hqCity'))
  readonly hqCity?: string

  @IsOptional()
  @IsString({ message: 'invalid organization address state /province' })
  @Transform(({ value }) => {
    const val = trimStringAndValidateNotEmpty(value, 'hqProvince')
    return formatAddressState(val)
  })
  readonly hqProvince?: string

  @IsString()
  @IsOptional()
  @Transform(({ value }) => trimStringAndValidateNotEmpty(value, 'hqZipCode'))
  readonly hqZipCode?: string

  @IsString()
  @IsOptional()
  @Transform(({ value }) => trimStringAndValidateNotEmpty(value, 'hqCountry'))
  readonly hqCountry?: string

  @IsString()
  @IsOptional()
  @Transform(({ value }) => trimStringAndValidateNotEmpty(value, 'hqPhoneNumber'))
  readonly hqPhoneNumber?: string
}
