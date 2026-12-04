import { Module } from '@nestjs/common';
import { PaymentsController } from './payments.controller.js';
import { PaymentsService } from './payments.service.js';
import {ConfigModule, ConfigService} from '@nestjs/config';
import Joi from 'joi';
import { LoggerModule, NOTIFICATIONS_SERVICE } from '@app/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal:true,
      validationSchema:Joi.object({
        PORT:Joi.number().required(),
        STRIPE_SECRET_KEY:Joi.string().required(),
        NOTIFICATION_PORT:Joi.number().required(),
        NOTIFICATION_HOST:Joi.string().required(),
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
      }
    ])
  ],
  controllers: [PaymentsController],
  providers: [PaymentsService],
})
export class PaymentsModule {}
