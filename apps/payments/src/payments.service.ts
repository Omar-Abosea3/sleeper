import { BadRequestException, Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { CheckoutSessionCreated, CreateCheckoutSessionDTO, NOTIFICATIONS_SERVICE, PAYMENT_FAILED_EVENT, PAYMENT_SUCCEEDED_EVENT, RESERVATIONS_SERVICE } from '@app/common';
import { Stripe } from 'stripe';
import { ClientProxy } from '@nestjs/microservices';
import { PaymentCreateChargeDto } from './dto/create-charge.dto.js';
@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);
  private readonly stripe: Stripe;
  constructor(private readonly configService: ConfigService, @Inject(NOTIFICATIONS_SERVICE) private readonly notificationService: ClientProxy, @Inject(RESERVATIONS_SERVICE) private readonly reservationService: ClientProxy) {
    this.stripe = new Stripe(
      this.configService.getOrThrow<string>('STRIPE_SECRET_KEY'),
      {
        apiVersion: '2026-11-18.endive',
      },
    );
  }

  async createCharge({ amount, email }: PaymentCreateChargeDto) {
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
    this.notificationService.emit('notify_email', { email, text: `Your payment of $${amount} has completed successfully` });
    return paymentIntent;
  }

  async createCheckoutSession({
    amount,
    email,
    reservationId
  }: CreateCheckoutSessionDTO): Promise<CheckoutSessionCreated> {
    const session = await this.stripe.checkout.sessions.create({
      mode: "payment",
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: 'usd',
            unit_amount: Math.round(amount * 100),
            product_data: {
              name: "sleepr reservation"
            }
          }
        }
      ],
      success_url: this.configService.getOrThrow('STRIPE_SUCCESS_URL'),
      cancel_url: this.configService.getOrThrow('STRIPE_CANCEL_URL'),
      metadata: { reservationId },
      customer_email: email,
      client_reference_id: reservationId
    });
    if (!session.url) {
      throw new BadRequestException('Stripe checkout session did not return a URL');
    }
    return { id: session.id, url: session.url };
  }

  constructEvent(payload: Buffer, signature: string): Stripe.Event {
    return this.stripe.webhooks.constructEvent(
      payload,
      signature,
      this.configService.getOrThrow('STRIPE_WEBHOOK_SECRET')
    )
  };

  handleEvent(event: Stripe.Event) {
    switch (event.type) {
      case 'checkout.session.completed':
      case 'checkout.session.async_payment_succeeded': {
        const session = event.data.object;
        // completed fires even for unpaid async payment methods -
        // async_payment_succeeded covers those once they settle
        if (session.payment_status !== 'unpaid') {
          this.handlePaymentSucceeded(session);
        }
        break;
      }
      case 'checkout.session.async_payment_failed':
      case 'checkout.session.expired': {
        this.handlePaymentFaild(event.data.object, event.type);
        break;
      }
      default:
        this.logger.debug(`Unhandeld Stripe Event type: ${event.type}`)

    }
  }

  private handlePaymentSucceeded(session: Stripe.Checkout.Session) {
    const reservationId = session.metadata?.reservationId;
    if (!reservationId) {
      this.logger.warn(`Checkout Session ${session.id} completed without reservationId`);
      return;
    }
    this.reservationService.emit(PAYMENT_SUCCEEDED_EVENT, {
      reservationId,
      paymentIntentId: session.payment_intent,
    });
    const email = session.customer_details?.email ?? session.customer_email;
    if (email) {
      this.notificationService.emit('notify_email', {
        email,
        text: `Your Payment of ${(session.amount_total ?? 0) / 100} has completed successfully`
      })
    }
  }

  private handlePaymentFaild(session: Stripe.Checkout.Session, reason: string) {
    const reservationId = session.metadata?.reservationId;
    if (!reservationId) {

      return;
    }
    this.reservationService.emit(PAYMENT_FAILED_EVENT, {
      reservationId,
      reason
    });
    const email = session.customer_details?.email ?? session.customer_email;
    if (email) {
      this.notificationService.emit('notify_email', {
        email,
        text: `Your Payment of ${(session.amount_total ?? 0) / 100} has completed successfully`
      })
    }
  }
}
