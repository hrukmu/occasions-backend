import { OccasionType } from '../occasion-type.entity'

export class OccasionTypesWithCountDto {
  occasionTypes: OccasionType[]
  totalCount: number
}
