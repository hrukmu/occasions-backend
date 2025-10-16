import { Transform } from 'class-transformer'
import { IsEmail } from 'class-validator'
import { trimStringAndValidateNotEmpty } from '@app/helpers'

export class ForgotPasswordDto {
  @IsEmail()
  @Transform(({ value }) => trimStringAndValidateNotEmpty(value, 'email'))
  readonly email: string
}
