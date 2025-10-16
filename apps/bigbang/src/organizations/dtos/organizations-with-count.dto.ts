import { Type } from 'class-transformer'
import { IsArray, IsNumber } from 'class-validator'
import { Organization } from '../organization.entity'

export class OrgnizationsWithCountDto {
  @Type(() => Organization)
  @IsArray()
  readonly organizations: Organization[]

  @IsNumber()
  readonly totalCount: number
}
