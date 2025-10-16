import { OmitType, PartialType } from '@nestjs/swagger'
import { CreateOccasionEventDto } from './create-occasion-event.dto'

export class UpdateOccasionEventDto extends PartialType(OmitType(CreateOccasionEventDto, ['occasionId'] as const)) {}
