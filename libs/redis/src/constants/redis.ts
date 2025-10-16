import { Settings } from 'redlock'

export const REDIS_PROVIDER_ID = 'REDIS_CLIENT'

export const REDLOCK_PROVIDER_ID = 'REDLOCK_CLIENT'
export const REDLOCK_TTL = 12000
export const REDLOCK_TTL_EXTENDED = 5000
export const REDLOCK_SETTINGS: Settings = {
  driftFactor: 0.01,
  retryCount: 20,
  retryDelay: 500,
  retryJitter: 500,
  automaticExtensionThreshold: 500,
}
