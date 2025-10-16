import { Inject, Injectable, Logger, OnModuleDestroy } from '@nestjs/common'
import { createCipheriv, createDecipheriv } from 'crypto'
import { RedisExpireTime } from './enum/redis-expire-time.enum'
import { Redis } from 'ioredis'
import { ConfigService } from '@nestjs/config'
import { getErrorMessage, getLogName } from '@app/helpers'
import { REDIS_PROVIDER_ID } from './constants/redis'

@Injectable()
export class RedisRepository implements OnModuleDestroy {
  private readonly logger: Logger
  private readonly encryptionKey: Buffer
  private readonly encryptionIv: Buffer

  constructor(
    @Inject(REDIS_PROVIDER_ID) private readonly redisClient: Redis,
    configService: ConfigService
  ) {
    this.encryptionKey = Buffer.from(configService.getOrThrow<string>('REDIS_ENCRYPTION_KEY'), 'hex')
    this.encryptionIv = Buffer.from(configService.getOrThrow<string>('REDIS_ENCRYPTION_IV'), 'hex')
    this.logger = new Logger(RedisRepository.name)

    this.redisClient.on('error', (error) => {
      const errorMessage = getErrorMessage(error)
      this.logger.error(error)
      this.logger.error(error, { errorMessage, event: 'RedisRepository:error' })
    })
  }

  onModuleDestroy(): void {
    this.logger.log({ novaMsg: 'redisClient.onModuleDestroy called' }, getLogName())
    void this.redisClient.quit()
  }

  zadd(prefix: string, key: string, scoresAndValues: (string | number | Buffer)[]) {
    return this.redisClient.zadd(`${prefix}:${key}`, 'GT', ...scoresAndValues)
  }

  async zrange(prefix: string, key: string, min: number, max: number) {
    return (await this.redisClient.zrange(`${prefix}:${key}`, min, max, 'BYSCORE')) || []
  }

  zremrangebyscore(prefix: string, key: string, min: number, max: number) {
    return this.redisClient.zremrangebyscore(`${prefix}:${key}`, min, max)
  }

  setAsJson(key: string, values: Record<string, unknown>) {
    return this.redisClient.set(`${key}`, JSON.stringify(values))
  }

  async getAsJson(key: string) {
    const valueString = await this.redisClient.get(key)
    return JSON.parse(valueString)
  }

  async smembres(prefix: string, key: string) {
    const valuesStrings = await this.redisClient.smembers(`${prefix}:${key}`)
    return valuesStrings.map((valueString) => JSON.parse(valueString))
  }

  async secureSet(prefix: string, key, value, redisExpireTime: RedisExpireTime) {
    const encryptedValue = this.encryptValue(JSON.stringify(value))
    await this.redisClient.set(`${prefix}:${key}`, encryptedValue)
    return this.redisClient.expire(`${prefix}:${key}`, redisExpireTime)
  }

  async secureGet(prefix: string, key: string) {
    const encryptedValue = await this.redisClient.get(`${prefix}:${key}`)
    const plainTextValue = this.decryptValue(encryptedValue)
    return plainTextValue ? JSON.parse(plainTextValue) : null
  }

  del(key: string) {
    return this.redisClient.del(key)
  }

  async keys(pattern: string) {
    const keys = await this.redisClient.keys(pattern)
    return keys ? keys : []
  }

  private encryptValue(plainText) {
    const cipher = createCipheriv('aes256', this.encryptionKey, this.encryptionIv)
    const encryptedMessage = cipher.update(plainText, 'utf8', 'hex') + cipher.final('hex')
    return encryptedMessage
  }

  private decryptValue(encryptedText) {
    const decipher = createDecipheriv('aes256', this.encryptionKey, this.encryptionIv)
    const decryptedMessage = decipher.update(encryptedText, 'hex', 'utf-8') + decipher.final('utf8')
    return decryptedMessage.toString()
  }

  sadd(key: string, values: (string | number | Buffer)[]) {
    return this.redisClient.sadd(key, values)
  }

  srem(key: string, values: (string | number | Buffer)[]) {
    return this.redisClient.srem(key, values)
  }

  sismember(key: string, member: string | Buffer | number) {
    return this.redisClient.sismember(key, member)
  }

  scard(key: string) {
    return this.redisClient.scard(key)
  }

  hSet(key: string, values: object) {
    return this.redisClient.hset(key, values)
  }

  hGet(key: string, field: string | Buffer) {
    return this.redisClient.hget(key, field)
  }

  hGetAll(key: string) {
    return this.redisClient.hgetall(key)
  }

  async exSet(key, value, redisExpireTime: RedisExpireTime): Promise<string> {
    return await this.redisClient.setex(key, value, redisExpireTime)
  }
}
