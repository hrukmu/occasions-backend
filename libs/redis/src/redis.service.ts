import { BadRequestException, Inject, Injectable, Logger } from '@nestjs/common'
import { getLogName } from '@app/helpers'
import { RedisRepository } from './redis.repository'
import { RedisExpireTime } from './enum/redis-expire-time.enum'
import { RedlockService } from './redlock.service'
import { Lock } from 'redlock'

@Injectable()
export class RedisService {
  private readonly logger: Logger

  constructor(
    @Inject(RedisRepository) private readonly redisRepository: RedisRepository,
    @Inject(RedlockService) private readonly redlockService: RedlockService
  ) {
    this.logger = new Logger(RedisService.name)
  }

  async redLockAcquire(key: string, lockTTL: number): Promise<Lock> {
    try {
      return await this.redlockService.acquire([key], lockTTL)
    } catch (err) {
      this.logger.error(
        {
          errorMessage: 'An error occurred in lock acquiring opertaion.',
          error: err instanceof Error ? err.message : err,
        },
        getLogName()
      )
    }
  }
  async redLockRelease(lock: Lock): Promise<void> {
    try {
      await this.redlockService.release(lock)
    } catch (err) {
      this.logger.error(
        {
          errorMessage: 'An error occurred during lock release.',
          error: err instanceof Error ? err.message : err,
        },
        getLogName()
      )
    }
  }

  addAsJson<T extends Record<string, unknown>>(key: string, values: T, prefix?: string) {
    if (prefix) {
      return this.redisRepository.setAsJson(`${prefix}:${key}`, values)
    }
    return this.redisRepository.setAsJson(key, values)
  }

  async getAsJson<T extends Record<string, unknown>>(key: string, prefix?: string): Promise<T> {
    if (prefix) {
      return this.redisRepository.getAsJson(`${prefix}:${key}`)
    }
    return this.redisRepository.getAsJson(key)
  }

  delete(key: string, prefix?: string) {
    if (prefix) {
      return this.redisRepository.del(`${prefix}:${key}`)
    }
    return this.redisRepository.del(key)
  }

  async getKeys(key: string, prefix?: string): Promise<string[]> {
    if (!key) throw new BadRequestException('key is required')

    const pattern = prefix ? `${prefix}:${key}` : key

    return this.redisRepository.keys(pattern)
  }

  addToSet(key: string, values: (string | number | Buffer)[], prefix?: string): Promise<number> {
    let setKey = key

    if (prefix) setKey = `${prefix}:${key}`

    return this.redisRepository.sadd(setKey, values)
  }

  async removeFromSet(key: string, values: (string | number | Buffer)[], prefix?: string): Promise<boolean> {
    let setKey = key

    if (prefix) setKey = `${prefix}:${key}`

    const response = await this.redisRepository.srem(setKey, values)

    return Boolean(response)
  }
  async existsInSet(key: string, member: string | Buffer | number, prefix?: string): Promise<boolean> {
    let setKey = key

    if (prefix) setKey = `${prefix}:${key}`

    const response = await this.redisRepository.sismember(setKey, member)

    return Boolean(response)
  }

  getLengthOfSet(key: string, prefix?: string): Promise<number> {
    let setKey = key

    if (prefix) setKey = `${prefix}:${key}`

    return this.redisRepository.scard(setKey)
  }

  addToHash(key: string, values: object, prefix?: string): Promise<number> {
    let setKey = key

    if (prefix) setKey = `${prefix}:${key}`

    return this.redisRepository.hSet(setKey, values)
  }

  getFieldFromHash(key: string, field: string | Buffer, prefix?: string): Promise<string> {
    let setKey = key

    if (prefix) setKey = `${prefix}:${key}`

    return this.redisRepository.hGet(setKey, field)
  }

  getAllFieldsFromHash(key: string, prefix?: string): Promise<Record<string, string>> {
    let setKey = key

    if (prefix) setKey = `${prefix}:${key}`

    return this.redisRepository.hGetAll(setKey)
  }
  async addToSetWithExpiry(key: string, value: any, redisExpireTime: RedisExpireTime, prefix?: string): Promise<string> {
    let setKey = key

    if (prefix) setKey = `${prefix}:${key}`

    return this.redisRepository.exSet(setKey, redisExpireTime, value)
  }
}
