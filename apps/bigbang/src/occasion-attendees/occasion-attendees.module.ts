import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { OccasionAttendeesController } from './occasion-attendees.controller'
import { OccasionAttendeesService } from './occasion-attendees.service'
import { OccasionAttendee as OccasionAttendeeEntity } from './occasion-attendee.entity'

@Module({
  imports: [TypeOrmModule.forFeature([OccasionAttendeeEntity])],
  controllers: [OccasionAttendeesController],
  providers: [OccasionAttendeesService],
  exports: [OccasionAttendeesService],
})
export class OccasionAttendeesModule {}
