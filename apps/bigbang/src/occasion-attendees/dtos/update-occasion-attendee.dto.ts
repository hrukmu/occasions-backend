import { PartialType, OmitType } from '@nestjs/swagger'
import { CreateOccasionAttendeeDto } from './create-occasion-attendee.dto'

export class UpdateOccasionAttendeeDto extends PartialType(OmitType(CreateOccasionAttendeeDto, ['occasionId', 'userId'])) {}
