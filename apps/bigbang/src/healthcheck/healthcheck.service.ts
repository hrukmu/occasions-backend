import { Injectable, InternalServerErrorException, Logger } from '@nestjs/common'
import { DataSource } from 'typeorm'
import { InjectDataSource } from '@nestjs/typeorm'
import { getLogName, makeDbRequest } from '@app/helpers'

@Injectable()
export class HealthcheckService {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  private readonly logger = new Logger(HealthcheckService.name)

  async pingDb(): Promise<void> {
    const queryRunner = this.dataSource.createQueryRunner('master')
    try {
      const startTime = performance.now()
      await makeDbRequest(queryRunner, `SELECT 1`, undefined, this.logger)
      const endTime = performance.now()
      this.logger.log({ executionTime: (endTime - startTime).toFixed(2) }, getLogName())
    } catch (error) {
      this.logger.error(error, getLogName())
      throw new InternalServerErrorException('Ping DB connection was failed')
    } finally {
      await queryRunner.release()
    }
  }
}
