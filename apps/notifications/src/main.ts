import { NestFactory } from '@nestjs/core';
import { NotificationsModule } from './notifications.module.js';
import {ConfigService} from '@nestjs/config';
import {Transport} from '@nestjs/microservices';
import {Logger} from 'nestjs-pino';
async function bootstrap() {
  const app = await NestFactory.create(NotificationsModule);
  const configService = app.get(ConfigService);
  console.log(configService.get('PORT'));
  
  app.connectMicroservice({
    transport:Transport.TCP,
    options:{
      host:'0.0.0.0',
      port:configService.get<number>('PORT')
    }
  })
  app.useLogger(app.get(Logger));
  await app.startAllMicroservices();
}
await bootstrap();
