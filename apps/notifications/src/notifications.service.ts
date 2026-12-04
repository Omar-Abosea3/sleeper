import { Injectable } from '@nestjs/common';
import { NotifyEmailDto } from './dto/notify-email.dto.js';
import * as nodemailer from 'nodemailer';
import { ConfigService } from '@nestjs/config';
@Injectable()
export class NotificationsService {
  private readonly transport: nodemailer.Transporter;

  constructor(private readonly configService:ConfigService) {
    this.transport = nodemailer.createTransport({
      service:'gmail',
      auth:{
        type: "OAuth2",
        user: this.configService.get('SMTP_USER'),
        clientId: this.configService.get('GOOGLE_OAUTH_CLIENT_ID'),
        clientSecret: this.configService.get('GOOGLE_OAUTH_CLIENT_SECRET'),
        refreshToken: this.configService.get('GOOGLE_OAUTH_CLIENT_REFRESH_TOKEN'),
      }
    });
  }

  async notifyEmail ({email , text} : NotifyEmailDto) {
    await this.transport.sendMail({
      from: this.configService.get('SMTP_USER'),
      to: email,
      subject: "Sleeper Notification",
      text
    })
  }
}
