import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { NOTIFICATIONS_SERVICE } from '@app/common';
import { Stripe } from 'stripe';
import { ClientProxy } from '@nestjs/microservices';
import { PaymentCreateChargeDto } from './dto/create-charge.dto.js';
@Injectable()
export class PaymentsService {
  private readonly stripe: Stripe;
  constructor(private readonly configService: ConfigService , @Inject(NOTIFICATIONS_SERVICE) private readonly notificationService:ClientProxy) {
    this.stripe = new Stripe(
      this.configService.getOrThrow<string>('STRIPE_SECRET_KEY'),
      {
        apiVersion: '2026-11-18.endive',
      },
    );
  }

  async createCharge({ amount , email }: PaymentCreateChargeDto) {
    const paymentIntent = await this.stripe.paymentIntents.create({
      amount: amount * 100,
      confirm: true,
      currency: 'usd',
      payment_method: 'pm_card_visa',
      automatic_payment_methods: {
        enabled: true,
        allow_redirects: 'never',
      },
    });
    this.notificationService.emit('notify_email' , {email , text:`Your payment of $${amount} has completed successfully`});
    return paymentIntent;
  }
}
