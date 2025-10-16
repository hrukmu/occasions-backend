import { Transform } from 'class-transformer'
import { IsArray, IsBoolean, IsInt, IsOptional, IsString } from 'class-validator'

import { trimStringAndValidateNotEmpty } from '@app/helpers'
import { Role } from '@app/auth'
import { BaseUserDto } from './base-user.dto'

export class CreateUserDto extends BaseUserDto {
  @IsString()
  @Transform(({ value }) => trimStringAndValidateNotEmpty(value, 'displayName'))
  readonly displayName: string

  @IsString()
  @IsOptional()
  @Transform(({ value }) => trimStringAndValidateNotEmpty(value, 'role'))
  readonly role: Role = Role.User

  @IsArray()
  @IsInt({ each: true })
  readonly orgIds: number[]

  @IsBoolean()
  @IsOptional()
  readonly avaiable?: boolean = false
}

export class CreateFirstOrgUserDto extends BaseUserDto {
  @IsString()
  @Transform(({ value }) => trimStringAndValidateNotEmpty(value, 'displayName'))
  readonly displayName: string

  @IsString()
  @IsOptional()
  @Transform(({ value }) => trimStringAndValidateNotEmpty(value, 'role'))
  readonly role: Role = Role.Admin

  @IsBoolean()
  @IsOptional()
  readonly avaiable?: boolean = false
}
