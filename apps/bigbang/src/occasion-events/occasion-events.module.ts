import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { OccasionEventsController } from './occasion-events.controller'
import { OccasionEventsService } from './occasion-events.service'
import { OccasionEvent } from './occasion-event.entity'
import { OccasionsModule } from '../occasions/occasions.module'

@Module({
  imports: [TypeOrmModule.forFeature([OccasionEvent]), OccasionsModule],
  controllers: [OccasionEventsController],
  providers: [OccasionEventsService],
  exports: [OccasionEventsService],
})
export class OccasionEventsModule {}
