import { BadRequestException, Controller, Headers, HttpCode, HttpStatus, Post,Req,type RawBodyRequest } from "@nestjs/common";
import { PaymentsService } from "./payments.service.js";
import { Request} from 'express';
import Stripe from "stripe";

@Controller('webhooks')
export class StripeWebhookController{
    constructor(private readonly paymentService:PaymentsService){}
    @Post('stripe')
    @HttpCode(HttpStatus.OK)
    handleStripeWebhook(
        @Req() request:RawBodyRequest<Request>,
        @Headers('stripe-signature') signature:string
    ){
        let event:Stripe.Event;
        try {
            event = this.paymentService.constructEvent(request?.rawBody! , signature)
        } catch (error) {
            throw new BadRequestException('Invalid Stripe webhook signature')
        }
        this.paymentService.handleEvent(event);
        return { received: true }
    }
}