import { DataSource } from 'typeorm'

// this is only needed for development
import { config } from 'dotenv'
import { baseDbConfig } from './ormconfig'

// only loads in dev env
if (process.env.NODE_ENV === 'development') {
  config({ path: '.env.development' })
}

export const AppDataSource = new DataSource({
  ...baseDbConfig,
  type: 'postgres',
  database: process.env.BIGBANG_POSTGRES_DB,
  host: process.env.BIGBANG_POSTGRES_WRITE_HOST,
  port: Number(process.env.BIGBANG_POSTGRES_PORT),
  username: process.env.BIGBANG_POSTGRES_USER,
  password: process.env.BIGBANG_POSTGRES_PASSWORD,
  migrations: ['apps/bigbang/src/db/*-migrations.ts', 'apps/bigbang/src/db/migrations/*-migrations.ts'],
  ssl: process.env.BIGBANG_POSTGRES_DB_USE_SSL === 'true' ? { rejectUnauthorized: true } : undefined,
})
