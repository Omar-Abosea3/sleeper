import { Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { CreateReservationDto } from './dto/create-reservation.dto.js';
import { UpdateReservationDto } from './dto/update-reservation.dto.js';
import { ReservationRepository } from './reservation.repository.js';
import { CheckoutSessionCreated, PaymentFailedDto, PAYMENTS_SERVICE, PaymentSucceededDto, UserDto } from '@app/common';
import { ClientProxy } from '@nestjs/microservices';
import { lastValueFrom, map } from 'rxjs';
import { ReservationStatus } from './models/reservation.schema.js';

@Injectable()
export class ReservationsService {
  private readonly logger = new Logger(ReservationsService.name)
  constructor(
    private readonly reservationRepository: ReservationRepository,
    @Inject(PAYMENTS_SERVICE) private readonly paymentService: ClientProxy,
  ) { }
  async create(createReservationDto: CreateReservationDto, user: UserDto) {
    if(createReservationDto.charge.card){
      return this.createWithDirectCharge(createReservationDto,user);
    }
    return this.createWithCheckoutSession(createReservationDto,user)

  }

  private async createWithDirectCharge({ charge, ...createReservationDto }: CreateReservationDto, { email, _id: userId }: UserDto) {
    const paymentIntent = await lastValueFrom(
      this.paymentService.send<{ id: string }>('create_charge', {
        ...charge,
        email,
      })
    )

    return this.reservationRepository.create({
      ...createReservationDto,
      amount: charge.amount,
      status: ReservationStatus.CONFIRMED,
      timestamp: new Date(),
      userId,
      invoiceId: paymentIntent.id
    });
  }

  private async createWithCheckoutSession({ charge, ...createReservationDto }: CreateReservationDto, { email, _id: userId }: UserDto){
    const reservation = await this.reservationRepository.create({
      ...createReservationDto,
      amount:charge.amount,
      timestamp:new Date(),
      userId,
      status:ReservationStatus.PENDING
    });

    const session = await lastValueFrom(
      this.paymentService.send<CheckoutSessionCreated>('create_checkout_session' , {
        amount:charge.amount,
        email,
        reservationId:reservation._id.toHexString()
      })
    );

    const updatedReservation = await this.reservationRepository.findOneAndUpdate({_id:reservation._id},{
      $set:{checkoutSessionId:session.id}
    });
    return {...updatedReservation, paymentUrl:session.url}
  }
  async findAll() {
    return this.reservationRepository.find({});
  }

  async findOne(_id: string) {
    return this.reservationRepository.findOne({ _id });
  }

  async update(_id: string, updateReservationDto: UpdateReservationDto) {
    return this.reservationRepository.findOneAndUpdate(
      { _id },
      { $set: updateReservationDto },
    );
  }

  async remove(_id: string) {
    return this.reservationRepository.findOneAndDelete({ _id });
  }

  async handlePaymentSucceeded({
    reservationId,
    paymentIntentId
  }:PaymentSucceededDto){
    this.logger.log(`payment succeeded for reservation : ${reservationId}`);
    try {
      await this.reservationRepository.findOneAndUpdate({_id:reservationId} ,{$set:{status:ReservationStatus.CONFIRMED , invoiceId: paymentIntentId}})
    } catch (err) {
      if (err instanceof NotFoundException){
        throw err
      };
      this.logger.warn(`Recived payment for unknown reservation ${reservationId}`)
    }
  }
  async handlePaymentFaild({
    reservationId,
    reason
  }:PaymentFailedDto){
    this.logger.log(`payment faild for reservation : ${reservationId}`);
    try {
      await this.reservationRepository.findOneAndUpdate({_id:reservationId , status:ReservationStatus.PENDING} ,{$set:{status:ReservationStatus.CANCELLED}})
    } catch (err) {
      if (err instanceof NotFoundException){
        throw err
      };
    }
  }
}
