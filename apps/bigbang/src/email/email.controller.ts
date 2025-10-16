import { Controller, Get, Logger, UseGuards } from '@nestjs/common'
import { getLogName, StatusOkDto } from '@app/helpers'
import { Role, RoleAndOrgsGuard } from '@app/auth'

@Controller('api/v1/email')
export class EmailController {
  private readinessHealthCounter = 0
  constructor() {}

  private readonly logger = new Logger(EmailController.name)

  @UseGuards(RoleAndOrgsGuard(Role.User))
  @Get('/handle-check')
  handleReadinessEmail(): StatusOkDto {
    const startTime = performance.now()
    this.readinessHealthCounter = this.readinessHealthCounter + 1
    const endTime = performance.now()
    this.logger.log({ executionTime: (endTime - startTime).toFixed(2) }, getLogName())
    return { status: 'OK' }
  }
}
