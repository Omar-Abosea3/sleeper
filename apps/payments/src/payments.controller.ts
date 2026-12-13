import { Controller, Get, UsePipes, ValidationPipe } from '@nestjs/common';
import { PaymentsService } from './payments.service.js';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { PaymentCreateChargeDto } from './dto/create-charge.dto.js';
import { CreateCheckoutSessionDTO } from '@app/common';

@Controller()
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @MessagePattern('create_charge')
  @UsePipes(new ValidationPipe())
  async createCharge(@Payload() data: PaymentCreateChargeDto) {
    return this.paymentsService.createCharge(data);
  }

  @MessagePattern('create_checkout_session')
  @UsePipes(new ValidationPipe())
  async createCheckoutSession(@Payload() data:CreateCheckoutSessionDTO) {
    return this.paymentsService.createCheckoutSession(data);
  }
}
