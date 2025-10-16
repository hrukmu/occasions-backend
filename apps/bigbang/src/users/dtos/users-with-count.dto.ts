import { Type } from 'class-transformer'
import { IsArray, IsNumber } from 'class-validator'
import { User } from '../user.entity'

export class UsersWithCountDto {
  @Type(() => User)
  @IsArray()
  readonly users: User[]

  @IsNumber()
  readonly totalCount: number
}
