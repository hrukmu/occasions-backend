import { IsNotEmpty, IsNumber } from 'class-validator'

export class RemoveOrgFromEntityDto {
  @IsNotEmpty()
  @IsNumber()
  orgId: number
}
