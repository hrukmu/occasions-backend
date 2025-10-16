import { Provider } from '@nestjs/common'
import Redis from 'ioredis'
import Redlock from 'redlock'

import { REDIS_PROVIDER_ID, REDLOCK_PROVIDER_ID, REDLOCK_SETTINGS } from './constants/redis'
import { ConfigService } from '@nestjs/config'
import { getRedisConnectionOptions } from './utils/connection-options'

export type RedisClient = Redis

export const RedisProvider: Provider = {
  useFactory: (configService: ConfigService): RedisClient => new Redis({ ...getRedisConnectionOptions(configService) }),
  provide: REDIS_PROVIDER_ID,
  inject: [ConfigService],
}

export const RedlockProvider: Provider = {
  useFactory: (redis: RedisClient): Redlock => {
    const redlockClient = new Redlock([redis], REDLOCK_SETTINGS)
    return redlockClient
  },
  inject: [REDIS_PROVIDER_ID],
  provide: REDLOCK_PROVIDER_ID,
}
