import { NestFactory, Reflector } from '@nestjs/core'
import { ClassSerializerInterceptor, Logger, ValidationPipe } from '@nestjs/common'
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger'
import { RedisStore } from 'connect-redis'
import { ConfigService } from '@nestjs/config'
import Redis from 'ioredis'
import * as session from 'express-session'
import * as passport from 'passport'
import helmet from 'helmet'

import { Logger as PinoLogger, LoggerErrorInterceptor } from 'nestjs-pino'

import { BigbangModule } from './bigbang.module'
import { NestExpressApplication } from '@nestjs/platform-express'
import { json, urlencoded } from 'express'
import { UsersService } from './users/users.service'
import { getRedisConnectionOptions } from '@app/redis/utils/connection-options'

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(BigbangModule, { bufferLogs: true })

  const configService = app.get(ConfigService)

  const envConfig = {
    BIGBANG_PORT: parseInt(configService.get<string>('BIGBANG_PORT')),
    COOKIE_KEY: configService.get('COOKIE_KEY'),
    COOKIE_EXPIRATION_TIME: parseInt(configService.get('COOKIE_EXPIRATION_TIME')),
    NOVA_APP_UI_URL: configService.get('NOVA_APP_UI_URL'),
    NOVA_APP_UI_URL_ALTERNATIVE: configService.get('NOVA_APP_UI_URL_ALTERNATIVE'),
    MESSAGE_SERVERS: configService.get('MESSAGE_SERVERS'),
    REDIS_CONFIG: getRedisConnectionOptions(configService),
  }

  app.useLogger(app.get(PinoLogger))
  app.useGlobalInterceptors(new LoggerErrorInterceptor())
  const logger = new Logger('bootstrap')
  logger.log({ env: process.env.NODE_ENV })
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
      enableDebugMessages: true,
    })
  )
  app.useGlobalInterceptors(new ClassSerializerInterceptor(app.get(Reflector)))

  const redisClient = new Redis(envConfig.REDIS_CONFIG)
  redisClient.on('error', (error: Error) => {
    logger.error(error)
    logger.error(error, { event: 'bootstrap:error' })
  })
  redisClient.on('connect', () => logger.log({ redisStatus: 'connect' }))
  redisClient.on('reconnecting', () => logger.warn({ redisStatus: 'reconnecting' }))
  redisClient.on('ready', () => logger.log({ redisStatus: 'ready' }))
  redisClient.on('close', () => logger.log({ redisStatus: 'close' }))

  const redisStore = new RedisStore({
    client: redisClient,
  })

  app.use(
    helmet.contentSecurityPolicy({
      directives: {
        defaultSrc: ["'self'"], // We allow downloading of resources only from our own domain
        scriptSrc: ["'self'", 'https://www.googletagmanager.com'],
        workerSrc: ["'self'", 'blob:'],
      },
    })
  )

  app.use(
    session({
      store: redisStore,
      secret: envConfig.COOKIE_KEY,
      resave: false,
      saveUninitialized: false,
      cookie: { maxAge: envConfig.COOKIE_EXPIRATION_TIME, secure: process.env.NODE_ENV === 'development' ? false : true },
    })
  )
  app.use(passport.initialize())
  app.use(passport.session())
  app.use(json({ limit: '50mb' }))
  app.use(urlencoded({ extended: true, limit: '50mb' }))
  app.enableCors({
    origin: [envConfig.NOVA_APP_UI_URL, envConfig.NOVA_APP_UI_URL_ALTERNATIVE],
    credentials: true,
  })
  app.enable('trust proxy')

  const docConfig = new DocumentBuilder()
    .setTitle('Bigbang API')
    .setDescription('The API for the bigbang service')
    .setVersion('1.0')
    .build()
  const swaggerOptions = {
    operationIdFactory: (controllerKey: string, methodKey: string) => methodKey,
  }
  const document = SwaggerModule.createDocument(app, docConfig, swaggerOptions)
  SwaggerModule.setup('api-bigbang', app, document)

  await app.listen(envConfig.BIGBANG_PORT, () => logger.log(`Rest server is listening on port ${envConfig.BIGBANG_PORT}`))
  await app.startAllMicroservices()
  app.enableShutdownHooks()

  process.on('SIGTERM', () => {
    void (async () => {
      try {
        logger.log({ method: 'bootstrap', message: 'Got SIGTERM. Bigbang Service Graceful shutdown start' })
        await app.close()
        process.exit(0)
      } catch (error) {
        logger.error({ method: 'bootstrap', errorMessage: 'Error during graceful shutdown', error })
        process.exit(1)
      }
    })()
  })

  await app.get(UsersService).loadNovaBotUserGlobally()
}

void bootstrap()
