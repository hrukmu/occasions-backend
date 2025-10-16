import { IsArray, IsNotEmpty, IsNumber } from 'class-validator'

export class AddOrgsToEntityDto {
  @IsArray()
  @IsNotEmpty()
  @IsNumber({}, { each: true })
  orgIds: number[]
}
