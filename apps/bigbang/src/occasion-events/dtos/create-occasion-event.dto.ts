import { IsString, IsOptional, IsNumber, IsEnum, IsObject, IsDateString, Min, IsPositive } from 'class-validator'
import { EventType, EventStatus } from '../occasion-event.entity'

export class CreateOccasionEventDto {
  @IsNumber()
  @IsPositive()
  occasionId: number

  @IsEnum(EventType)
  eventType: EventType

  @IsEnum(EventStatus)
  @IsOptional()
  status?: EventStatus

  @IsString()
  @IsOptional()
  title?: string | null

  @IsString()
  @IsOptional()
  description?: string | null

  @IsObject()
  @IsOptional()
  metadata?: Record<string, any> | null

  @IsNumber()
  @Min(0)
  @IsOptional()
  amount?: number | null

  @IsString()
  @IsOptional()
  currency?: string | null

  @IsDateString()
  @IsOptional()
  eventTimestamp?: string | null

  @IsNumber()
  @IsOptional()
  initiatorId?: number | null

  @IsNumber()
  @IsOptional()
  targetUserId?: number | null

  @IsNumber()
  @IsOptional()
  relatedEventId?: number | null

  @IsString()
  @IsOptional()
  notes?: string | null
}
