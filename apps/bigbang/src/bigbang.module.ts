import { MiddlewareConsumer, Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { ConfigModule, ConfigService } from '@nestjs/config'
import { LoggerModule } from 'nestjs-pino'
import * as Joi from 'joi'
import { v4 as uuid } from 'uuid'
import { Response } from 'express'
import { RequestWithUser } from '@app/auth'
import { PermissionsPolicyMiddleware } from '@app/helpers'
import { AuthModule } from './auth/auth.module'
import { UsersModule } from './users/users.module'
import { OrganizationsModule } from './organizations/organizations.module'
import { baseDbConfig } from './db/ormconfig'
import { HealthcheckModule } from './healthcheck/healthcheck.module'
import { TypeOrmCustomLogger } from './db/typeOrmCustomLogger'
import { OccasionTypesModule } from './occasion-types/occasion-types.module'
import { OccasionsModule } from './occasions/occasions.module'
import { OccasionEventsModule } from './occasion-events/occasion-events.module'
import { OccasionAttendeesModule } from './occasion-attendees/occasion-attendees.module'

@Module({
  imports: [
    LoggerModule.forRoot({
      pinoHttp: {
        customProps: (req: RequestWithUser) => {
          return {
            context: 'HTTP',
            reqUserId: req.user?.id || null,
            path: process.env.NODE_ENV === 'development' ? req.route.path : undefined,
          }
        },
        redact: process.env.NODE_ENV === 'development' ? ['req', 'res'] : ['req.headers.cookie'],
        quietReqLogger: true,
        genReqId: function (req: RequestWithUser, res: Response) {
          if (req.id) return req.id
          let id = req.get('X-Request-Id')
          if (id) return id
          id = uuid()
          res.header('X-Request-Id', id)
          return id
        },
        transport:
          process.env.NODE_ENV === 'development'
            ? {
                target: 'pino-pretty',
                options: {
                  singleLine: process.env.NODE_ENV === 'development' ? false : true,
                },
              }
            : undefined,
      },
    }),
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: `.env.${process.env.NODE_ENV}`,
      validationSchema: Joi.object({
        BIGBANG_PORT: Joi.number().required(),
        COOKIE_KEY: Joi.string().required(),
        COOKIE_EXPIRATION_TIME: Joi.number().required(),
        REDIS_HOST: Joi.string().required(),
        REDIS_PORT: Joi.string().required(),
        REDIS_USERNAME: Joi.string().required(),
        REDIS_PASSWORD: Joi.string().required(),
        REDIS_ENCRYPTION_KEY: Joi.string().required(),
        REDIS_ENCRYPTION_IV: Joi.string().required(),
        TYPEORM_SEEDING_FACTORIES: Joi.string().required(),
        TYPEORM_SEEDING_SEEDS: Joi.string().required(),
        BIGBANG_POSTGRES_WRITE_HOST: Joi.string().required(),
        BIGBANG_POSTGRES_READ_HOST: Joi.string().required(),
        BIGBANG_POSTGRES_PORT: Joi.number().required(),
        BIGBANG_POSTGRES_USER: Joi.string().required(),
        BIGBANG_POSTGRES_PASSWORD: Joi.string().required(),
        BIGBANG_POSTGRES_DB: Joi.string().required(),
        BIGBANG_POSTGRES_DB_USE_SSL: Joi.boolean().required(),
        NOVA_APP_UI_URL: Joi.string().required(),
        MAILER_SUPPORT_EMAIL: Joi.string().required(),
        MAILER_CLIENT_ID: Joi.string().required(),
        MAILER_CLIENT_SECRET: Joi.string().required(),
        MAILER_REFRESH_TOKEN: Joi.string().required(),
        // Google OAuth configuration
        GOOGLE_CLIENT_ID: Joi.string().required(),
        GOOGLE_CLIENT_SECRET: Joi.string().required(),
        GOOGLE_CALLBACK_URL: Joi.string().required(),
      }),
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        ...baseDbConfig,
        type: 'postgres',
        replication: {
          master: {
            host: configService.get('BIGBANG_POSTGRES_WRITE_HOST'),
            port: configService.get('BIGBANG_POSTGRES_PORT'),
            username: configService.get('BIGBANG_POSTGRES_USER'),
            password: configService.get('BIGBANG_POSTGRES_PASSWORD'),
            database: configService.get('BIGBANG_POSTGRES_DB'),
            ssl: configService.get('BIGBANG_POSTGRES_DB_USE_SSL') ? { rejectUnauthorized: true } : undefined,
          },
          slaves: [
            {
              host: configService.get('BIGBANG_POSTGRES_READ_HOST'),
              port: configService.get('BIGBANG_POSTGRES_PORT'),
              username: configService.get('BIGBANG_POSTGRES_USER'),
              password: configService.get('BIGBANG_POSTGRES_PASSWORD'),
              database: configService.get('BIGBANG_POSTGRES_DB'),
              ssl: configService.get('BIGBANG_POSTGRES_DB_USE_SSL') ? { rejectUnauthorized: true } : undefined,
            },
          ],
          rejectUnauthorized: true,
        },
        synchronize: process.env.NODE_ENV === 'development',
        maxQueryExecutionTime: 1000,
        logging: true,
        logger: new TypeOrmCustomLogger(),
        extra: { idle_in_transaction_session_timeout: 0, connectionTimeoutMillis: 0 },
      }),
    }),
    AuthModule,
    UsersModule,
    OrganizationsModule,
    OccasionsModule,
    OccasionTypesModule,
    OccasionEventsModule,
    OccasionAttendeesModule,
    HealthcheckModule,
  ],
})
export class BigbangModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(PermissionsPolicyMiddleware).forRoutes('*')
  }
}
