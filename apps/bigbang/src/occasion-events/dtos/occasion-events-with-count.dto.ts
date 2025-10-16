import { OccasionEvent } from '../occasion-event.entity'

export class OccasionEventsWithCountDto {
  events: OccasionEvent[]
  totalCount: number
}
