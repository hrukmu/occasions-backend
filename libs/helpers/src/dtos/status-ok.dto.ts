import { IsNotEmpty, IsString } from 'class-validator'

export class StatusOkDto {
  @IsString()
  @IsNotEmpty()
  status: 'OK'
}
