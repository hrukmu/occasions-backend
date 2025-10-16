import { trimStringAndValidateNotEmpty } from '@app/helpers'
import { Transform } from 'class-transformer'
import { IsString } from 'class-validator'

export class ResetPasswordDto {
  @IsString()
  @Transform(({ value }) => trimStringAndValidateNotEmpty(value, 'token'))
  readonly token: string

  @IsString()
  @Transform(({ value }) => trimStringAndValidateNotEmpty(value, 'new password'))
  readonly newPassword: string

  @IsString()
  @Transform(({ value }) => trimStringAndValidateNotEmpty(value, 'new password confirmation'))
  readonly newPasswordConfirmation: string
}
