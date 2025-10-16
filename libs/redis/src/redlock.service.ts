import { logErrorMessage } from '@app/helpers'
import { Inject, Injectable, Logger } from '@nestjs/common'
import Redlock, { ResourceLockedError, Lock } from 'redlock'
import { REDLOCK_PROVIDER_ID } from './constants/redis'

@Injectable()
export class RedlockService {
  private readonly logger: Logger

  constructor(@Inject(REDLOCK_PROVIDER_ID) private readonly redlockClient: Redlock) {
    this.logger = new Logger(RedlockService.name)

    this.redlockClient.on('error', (error) => {
      // Ignore cases where a resource is explicitly marked as locked on a client.
      if (error instanceof ResourceLockedError) {
        logErrorMessage(error, this.logger, 'RedlockService:ResourceLockedError')
        return
      }
      // Log all other errors.
      logErrorMessage(error, this.logger, 'RedlockService:error')
    })
  }

  acquire(resources: string[], ttl: number): Promise<Lock> {
    return this.redlockClient.acquire(resources, ttl)
  }

  extend(lock: Lock, ttl: number): Promise<Lock> {
    return lock.extend(ttl)
  }

  async release(lock: Lock): Promise<void> {
    await lock.release()
  }
}
