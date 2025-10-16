import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { OccasionsController } from './occasions.controller'
import { Occasion as OccasionEntity } from './occasion.entity'
import { OccasionType } from '../occasion-types/occasion-type.entity'
import { OrganizationsModule } from '../organizations/organizations.module'
import { OccasionTypesModule } from '../occasion-types/occasion-types.module'
import { OccasionsService } from './occasions.service'

@Module({
  imports: [TypeOrmModule.forFeature([OccasionEntity, OccasionType]), OrganizationsModule, OccasionTypesModule],
  controllers: [OccasionsController],
  providers: [OccasionsService],
  exports: [OccasionsService],
})
export class OccasionsModule {}
