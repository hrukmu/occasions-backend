import { Module } from '@nestjs/common'
import { HandlebarsAdapter } from '@nestjs-modules/mailer/dist/adapters/handlebars.adapter'
import { join } from 'path'
import { google } from 'googleapis'
import { MailerModule as NestMailerModule } from '@nestjs-modules/mailer'
import { EmailController } from './email.controller'
import { EmailService } from './email.service'

const OAuth2 = google.auth.OAuth2

const oauth2Client = new OAuth2(process.env.MAILER_CLIENT_ID, process.env.MAILER_CLIENT_SECRET, process.env.MAILER_REDIRECT_URL)

oauth2Client.setCredentials({
  refresh_token: process.env.MAILER_REFRESH_TOKEN,
})

@Module({
  imports: [
    NestMailerModule.forRootAsync({
      useFactory: () => ({
        transport: {
          host: 'smtp.gmail.com',
          port: 465,
          secure: true,
          auth: {
            type: 'OAuth2',
            user: process.env.MAILER_SUPPORT_EMAIL,
            clientId: process.env.MAILER_CLIENT_ID,
            clientSecret: process.env.MAILER_CLIENT_SECRET,
            refreshToken: process.env.MAILER_REFRESH_TOKEN,
          },
          tls: { rejectUnauthorized: false },
        },
        defaults: {
          from: 'support@novaops.ai',
        },
        template: {
          dir: join(__dirname, 'email', 'templates'),
          adapter: new HandlebarsAdapter(),
          options: {
            strict: true,
          },
        },
      }),
    }),
  ],
  controllers: [EmailController],
  providers: [EmailService],
  exports: [EmailService],
})
export class EmailModule {}
