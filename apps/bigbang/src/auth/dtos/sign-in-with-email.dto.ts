import { trimStringAndValidateNotEmpty } from '@app/helpers'
import { Transform } from 'class-transformer'
import { IsEmail, IsString } from 'class-validator'

export class SignInUserWithEmailDto {
  @IsEmail()
  @Transform(({ value }) => trimStringAndValidateNotEmpty(value, 'email'))
  readonly email: string

  @IsString()
  @Transform(({ value }) => trimStringAndValidateNotEmpty(value, 'password'))
  readonly password: string
}
