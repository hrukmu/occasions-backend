import { Controller, Get, Logger } from '@nestjs/common'
import { getLogName } from '@app/helpers'
import { HealthcheckService } from './healthcheck.service'

@Controller('healthcheck')
export class HealthcheckController {
  private readinessHealthCounter = 0
  constructor(private healthcheckService: HealthcheckService) {}

  private readonly logger = new Logger(HealthcheckController.name)

  @Get('/liveness')
  handleLivenessHealthcheck() {
    return
  }

  @Get('/readiness')
  async handleReadinessHealthcheck() {
    const startTime = performance.now()
    this.readinessHealthCounter = this.readinessHealthCounter + 1
    await this.healthcheckService.pingDb()
    const endTime = performance.now()
    this.logger.log({ executionTime: (endTime - startTime).toFixed(2) }, getLogName())
    return
  }
}
