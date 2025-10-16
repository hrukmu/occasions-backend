import { Transform } from 'class-transformer'
import { IsEmail, IsString } from 'class-validator'
import { trimStringAndValidateNotEmpty } from '@app/helpers'

export class AuthCodeVerificationDto {
  @IsString()
  @Transform(({ value }) => trimStringAndValidateNotEmpty(value, 'authCode'))
  readonly authCode: string

  @IsEmail()
  @Transform(({ value }) => trimStringAndValidateNotEmpty(value, 'email'))
  readonly email: string

  // password should also be passed in
}
