import { OccasionType } from '../occasion-types/occasion-type.entity'
import { Occasion } from '../occasions/occasion.entity'
import { OccasionEvent } from '../occasion-events/occasion-event.entity'
import { Organization } from '../organizations/organization.entity'
import { User } from '../users/user.entity'

export const baseDbConfig = {
  entities: [Organization, User, Occasion, OccasionType, OccasionEvent],
  synchronize: false,
}
