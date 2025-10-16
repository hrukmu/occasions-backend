import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { OccasionTypesController } from './occasion-types.controller'
import { OccasionTypesService } from './occasion-types.service'
import { OccasionType as OccasionTypeEntity } from './occasion-type.entity'
import { OrganizationsModule } from '../organizations/organizations.module'

@Module({
  imports: [TypeOrmModule.forFeature([OccasionTypeEntity]), OrganizationsModule],
  controllers: [OccasionTypesController],
  providers: [OccasionTypesService],
  exports: [OccasionTypesService],
})
export class OccasionTypesModule {}
