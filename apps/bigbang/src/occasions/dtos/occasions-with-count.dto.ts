import { Occasion } from '../occasion.entity'

export class OccasionsWithCountDto {
  occasions: Occasion[]
  totalCount: number
}
