import * as Joi from 'joi'
import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { RedisProvider, RedlockProvider } from './redis.provider'
import { RedisService } from './redis.service'
import { RedisRepository } from './redis.repository'
import { RedlockService } from './redlock.service'

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: false,
      envFilePath: `.env.${process.env.NODE_ENV}`,
      validationSchema: Joi.object({
        REDIS_HOST: Joi.string().required(),
        REDIS_PORT: Joi.string().required(),
        REDIS_USERNAME: Joi.string().required(),
        REDIS_PASSWORD: Joi.string().required(),
      }),
    }),
  ],
  providers: [RedisProvider, RedlockProvider, RedisService, RedisRepository, RedlockService],
  exports: [RedisService],
})
export class RedisModule {}
