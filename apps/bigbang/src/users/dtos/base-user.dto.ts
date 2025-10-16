import { trimStringAndValidateNotEmpty } from '@app/helpers'
import { Transform } from 'class-transformer'
import { IsBoolean, IsEmail, IsEnum, IsISO8601, IsOptional, IsString } from 'class-validator'
import { UserAvailabilityStatus } from '../enum/userAvailabilityStatus.enum'

export class BaseUserDto {
  @IsEmail()
  readonly email: string

  @IsString()
  @IsOptional()
  @Transform(({ value }) => trimStringAndValidateNotEmpty(value, 'password'))
  password?: string

  @IsString()
  @Transform(({ value }) => trimStringAndValidateNotEmpty(value, 'firstName'))
  readonly firstName: string

  @IsString()
  @Transform(({ value }) => trimStringAndValidateNotEmpty(value, 'lastName'))
  readonly lastName: string

  @IsString()
  @IsOptional()
  @Transform(({ value }) => trimStringAndValidateNotEmpty(value, 'displayName'))
  readonly displayName?: string

  @IsString()
  @IsOptional()
  @Transform(({ value }) => trimStringAndValidateNotEmpty(value, 'phoneNumber'))
  readonly phoneNumber?: string

  @IsString()
  @IsOptional()
  @Transform(({ value }) => trimStringAndValidateNotEmpty(value, 'jobTitle'))
  readonly jobTitle?: string

  @IsOptional()
  @IsEnum(UserAvailabilityStatus, { message: 'invalid user availability status' })
  readonly availabilityStatus?: UserAvailabilityStatus | null

  @IsISO8601()
  @IsOptional()
  readonly acceptedInviteOn?: Date

  @IsBoolean()
  @IsOptional()
  readonly isActive?: boolean

  @IsBoolean()
  @IsOptional()
  readonly isInternal?: boolean
}
