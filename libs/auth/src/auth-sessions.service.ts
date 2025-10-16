import { Injectable, Logger } from '@nestjs/common'
import { RedisService } from '@app/redis'
import { SerializedUser } from './role.types'
import { SessionDataDto } from './dtos/session-data.dto'
import { getLogName, logErrorMessage, StatusOkDto } from '@app/helpers'

@Injectable()
export class AuthSessionsService {
  private readonly logger = new Logger(AuthSessionsService.name)

  constructor(private readonly redisService: RedisService) {}

  async getAllSessionKeys(): Promise<string[]> {
    return this.redisService.getKeys('sess:*')
  }

  async getSessionData(key: string): Promise<SessionDataDto | null> {
    try {
      const data = await this.redisService.getAsJson<SessionDataDto>(key)
      return data || null
    } catch (e) {
      this.logger.log({ key, error: (e as Error).message, novaMsg: 'unable to get session data' }, getLogName())
      return null
    }
  }

  async updateSessionData(key: string, data: SessionDataDto): Promise<StatusOkDto | null> {
    try {
      await this.redisService.addAsJson(key, data as any)
      this.logger.log({ key, novaMsg: 'updated session' }, getLogName())
      return { status: 'OK' }
    } catch (e) {
      logErrorMessage(e, this.logger, getLogName(), { key, data })
      return null
    }
  }

  async patchUserInSessions(userId: number, patchPayload: Partial<SerializedUser>): Promise<number> {
    const keys = await this.getAllSessionKeys()
    if (!keys.length) {
      return 0
    }
    let numUpdated = 0
    for (const key of keys) {
      const sess = await this.getSessionData(key)
      if (sess?.passport?.user?.id === userId) {
        Object.assign(sess.passport.user, patchPayload)
        await this.updateSessionData(key, sess)
        numUpdated++
      }
    }
    this.logger.log({ userId, numUpdated, patchPayload }, getLogName())
    return numUpdated
  }
}
