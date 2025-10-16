import { ArrayNotEmpty, IsArray, IsEmail, IsInt } from 'class-validator'

export class InviteUserDto {
  @IsEmail()
  readonly email: string

  @ArrayNotEmpty()
  @IsArray()
  @IsInt({ each: true })
  readonly orgIds: number[]
}
