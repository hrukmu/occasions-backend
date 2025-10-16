import { IsOptional, IsEnum } from 'class-validator'
import { BaseUserDto } from './base-user.dto'
import { Role } from '@app/auth'

export class UpdateUserDto extends BaseUserDto {
  @IsEnum(Role)
  @IsOptional()
  readonly role?: Role
}
