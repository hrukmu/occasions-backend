import { IsString, IsOptional, IsEnum } from 'class-validator'
import { EventStatus } from '../occasion-event.entity'

export class ProcessOccasionEventDto {
  @IsEnum(EventStatus)
  status: EventStatus

  @IsString()
  @IsOptional()
  notes?: string | null
}
