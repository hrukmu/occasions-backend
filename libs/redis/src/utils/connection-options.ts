import { ConfigService } from '@nestjs/config'
import { RedisOptions } from 'ioredis'

export const getRedisConnectionOptions = (configService: ConfigService): RedisOptions => {
  return {
    retryStrategy: function (times: number) {
      return Math.max(Math.min(Math.exp(times), 20000), 1000)
    },
    maxRetriesPerRequest: null,
    enableOfflineQueue: false,
    host: configService.get('REDIS_HOST'),
    port: configService.get('REDIS_PORT'),
    username: configService.get('REDIS_USERNAME'),
    password: configService.get('REDIS_PASSWORD'),
    showFriendlyErrorStack: true,
  }
}
