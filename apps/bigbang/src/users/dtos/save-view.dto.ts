import { trimStringAndValidateNotEmpty } from '@app/helpers'
import { Transform } from 'class-transformer'
import { IsObject, IsString } from 'class-validator'

export class CreateSavedViewDto {
  @IsString()
  @Transform(({ value }) => trimStringAndValidateNotEmpty(value, 'title'))
  title: string

  @IsString()
  @Transform(({ value }) => trimStringAndValidateNotEmpty(value, 'datagridId'))
  datagridId: string

  @IsObject()
  state: object
}

export class UpdateSavedViewDto extends CreateSavedViewDto {
  @IsString()
  @Transform(({ value }) => trimStringAndValidateNotEmpty(value, 'oldTitle'))
  oldTitle: string
}

export class DeleteSavedViewDto {
  @IsString()
  title: string

  @IsString()
  datagridId: string
}
