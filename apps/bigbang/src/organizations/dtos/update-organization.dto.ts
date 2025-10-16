import { IsString, IsOptional } from 'class-validator'
import { BaseOrganizationDto } from './base-organization.dto'
import { Transform } from 'class-transformer'
import { trimStringAndValidateNotEmpty } from '@app/helpers'

export class UpdateOrganizationDto extends BaseOrganizationDto {
  @IsString()
  @IsOptional()
  @Transform(({ value }) => trimStringAndValidateNotEmpty(value, 'title'))
  readonly title?: string

  @IsString()
  @IsOptional()
  @Transform(({ value }) => trimStringAndValidateNotEmpty(value, 'status'))
  readonly status?: string
}
