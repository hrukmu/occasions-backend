import { Module } from '@nestjs/common'
import { ConfigModule, ConfigService } from '@nestjs/config'
import { AthenaClient } from '@aws-sdk/client-athena'
import { CosmicRayService } from './cosmic-ray.service'

@Module({
  imports: [ConfigModule],
  providers: [
    {
      provide: AthenaClient,
      useFactory: (configService: ConfigService) => {
        return new AthenaClient({
          region: configService.get('AWS_ATHENA_REGION') || 'us-east-1',
          credentials:
            configService.get('AWS_ATHENA_ACCESS_KEY_ID') && configService.get('AWS_ATHENA_SECRET_ACCESS_KEY')
              ? {
                  accessKeyId: configService.get('AWS_ATHENA_ACCESS_KEY_ID'),
                  secretAccessKey: configService.get('AWS_ATHENA_SECRET_ACCESS_KEY'),
                }
              : undefined, // Use default AWS credential chain if not provided
        })
      },
      inject: [ConfigService],
    },
    CosmicRayService,
  ],
  exports: [CosmicRayService],
})
export class CosmicRayModule {}
