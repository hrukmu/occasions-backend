import { IsOptional, IsString } from 'class-validator'
import { BaseOrganizationDto } from './base-organization.dto'
import { trimStringAndValidateNotEmpty } from '@app/helpers'
import { Transform } from 'class-transformer'

export class CreateOrganizationDto extends BaseOrganizationDto {
  @IsString()
  @Transform(({ value }) => trimStringAndValidateNotEmpty(value, 'title'))
  readonly title: string

  @IsString()
  @IsOptional()
  @Transform(({ value }) => trimStringAndValidateNotEmpty(value, 'status'))
  readonly status: string = 'Active'
}
