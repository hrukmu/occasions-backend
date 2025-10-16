import { IsString, IsOptional, IsNumber, IsEnum } from 'class-validator'
import { Transform } from 'class-transformer'
import { trimStringAndValidateNotEmpty } from '@app/helpers'
import { AttendeeStatus } from '../occasion-attendee.entity'

export class CreateOccasionAttendeeDto {
  @IsNumber()
  occasionId: number

  @IsNumber()
  userId: number

  @IsEnum(AttendeeStatus)
  @IsOptional()
  status?: AttendeeStatus = AttendeeStatus.INVITED

  @IsString()
  @IsOptional()
  @Transform(({ value }) => trimStringAndValidateNotEmpty(value, 'notes'))
  notes?: string
}
