import { Module } from '@nestjs/common';
import { PaymentsController } from './payments.controller.js';
import { PaymentsService } from './payments.service.js';
import {ConfigModule, ConfigService} from '@nestjs/config';
import Joi from 'joi';
import { LoggerModule, NOTIFICATIONS_SERVICE, RESERVATIONS_SERVICE } from '@app/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { StripeWebhookController } from './stripe-webhook.controller.js';
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal:true,
      validationSchema:Joi.object({
        TCP_PORT:Joi.number().required(),
        HTTP_PORT:Joi.number().required(),
        STRIPE_SECRET_KEY:Joi.string().required(),
        NOTIFICATION_PORT:Joi.number().required(),
        NOTIFICATION_HOST:Joi.string().required(),
        STRIPE_SUCCESS_URL:Joi.string().required(),
        STRIPE_CANCEL_URL:Joi.string().required(),
        STRIPE_WEBHOOK_SECRET:Joi.string().required(),
        RESERVATIONS_PORT:Joi.number().required(),
        RESERVATIONS_HOST:Joi.string().required(),
      })
    }),
    LoggerModule,
    ClientsModule.registerAsync([
      {
        name:NOTIFICATIONS_SERVICE,
        useFactory : (configService:ConfigService) => ({
          transport:Transport.TCP,
          options:{
            host:configService.get<string>("NOTIFICATION_HOST"),
            port:configService.get<number>("NOTIFICATION_PORT")
          }
        }),
        inject:[ConfigService]
      },
      {
        name: RESERVATIONS_SERVICE,
        useFactory:(configService:ConfigService) => ({
          transport:Transport.TCP,
          options:{
            host:configService.get<string>("RESERVATIONS_HOST"),
            port:configService.get<number>("RESERVATIONS_PORT")
          }
        }),
        inject:[ConfigService]
      }
    ])
  ],
  controllers: [PaymentsController , StripeWebhookController],
  providers: [PaymentsService],
})
export class PaymentsModule {}
