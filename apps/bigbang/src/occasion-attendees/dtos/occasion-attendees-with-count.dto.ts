import { OccasionAttendee } from '../occasion-attendee.entity'

export class OccasionAttendeesWithCountDto {
  occasionAttendees: OccasionAttendee[]
  totalCount: number
}
