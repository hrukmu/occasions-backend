import { IsString } from 'class-validator'
import { Transform } from 'class-transformer'
import { trimStringAndValidateNotEmpty } from '@app/helpers'
import { User } from '../../users/user.entity'

export class UserAndAuthCodeDto {
  @IsString()
  readonly user: User

  @IsString()
  @Transform(({ value }) => trimStringAndValidateNotEmpty(value, 'auth code'))
  readonly plainTextAuthCode: string
}
