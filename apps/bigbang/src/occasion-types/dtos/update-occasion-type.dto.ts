import { PartialType, OmitType } from '@nestjs/swagger'
import { CreateOccasionTypeDto } from './create-occasion-type.dto'

export class UpdateOccasionTypeDto extends PartialType(OmitType(CreateOccasionTypeDto, ['orgIds'])) {}
