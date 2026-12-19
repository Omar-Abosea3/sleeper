import { Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { CreateReservationDto } from './dto/create-reservation.dto.js';
import { UpdateReservationDto } from './dto/update-reservation.dto.js';
import { ReservationRepository } from './reservation.repository.js';
import { CheckoutSessionCreated, PaymentFailedDto, PAYMENTS_SERVICE, PaymentSucceededDto, User } from '@app/common';
import { ClientProxy } from '@nestjs/microservices';
import { lastValueFrom, map } from 'rxjs';
import { Reservation, ReservationStatus } from './models/reservation.entity.js';

@Injectable()
export class ReservationsService {
  private readonly logger = new Logger(ReservationsService.name)
  constructor(
    private readonly reservationRepository: ReservationRepository,
    @Inject(PAYMENTS_SERVICE) private readonly paymentService: ClientProxy,
  ) { }
  async create(createReservationDto: CreateReservationDto, user: User) {
    if(createReservationDto.charge.card){
      return this.createWithDirectCharge(createReservationDto,user);
    }
    return this.createWithCheckoutSession(createReservationDto,user)

  }

  private async createWithDirectCharge({ charge, ...createReservationDto }: CreateReservationDto, { email, id: userId }: User) {
    const paymentIntent = await lastValueFrom(
      this.paymentService.send<{ id: string }>('create_charge', {
        ...charge,
        email,
      })
    )
    const reservation = Reservation.from({
      ...createReservationDto,
      amount: charge.amount,
      status: ReservationStatus.CONFIRMED,
      timestamp: new Date(),
      userId,
      invoiceId: paymentIntent.id
    });
    return this.reservationRepository.create(reservation);
  }

  private async createWithCheckoutSession({ charge, ...createReservationDto }: CreateReservationDto, { email, id: userId }: User){
    const reservation = Reservation.from({
      ...createReservationDto,
      amount:charge.amount,
      timestamp:new Date(),
      userId,
      status:ReservationStatus.PENDING
    });
    
    const createdReservation = await this.reservationRepository.create(reservation);

    const session = await lastValueFrom(
      this.paymentService.send<CheckoutSessionCreated>('create_checkout_session' , {
        amount:charge.amount,
        email,
        reservationId:createdReservation.id.toString()
      })
    );

    const updatedReservation = await this.reservationRepository.findOneAndUpdate({id:reservation.id},{
      checkoutSessionId:session.id
    });
    return {...updatedReservation, paymentUrl:session.url}
  }
  async findAll() {
    return this.reservationRepository.find({});
  }

  async findOne(id: number) {
    return this.reservationRepository.findOne({ id });
  }

  async update(id: number, updateReservationDto: UpdateReservationDto) {
    return this.reservationRepository.findOneAndUpdate(
      { id },
      updateReservationDto,
    );
  }

  async remove(id: number) {
    return this.reservationRepository.findOneAndDelete({ id });
  }

  async handlePaymentSucceeded({
    reservationId,
    paymentIntentId
  }:PaymentSucceededDto){
    this.logger.log(`payment succeeded for reservation : ${reservationId}`);
    try {
      await this.reservationRepository.findOneAndUpdate({id:+reservationId} ,{status:ReservationStatus.CONFIRMED , invoiceId: paymentIntentId})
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
      await this.reservationRepository.findOneAndUpdate({id:+reservationId , status:ReservationStatus.PENDING} ,{status:ReservationStatus.CANCELLED})
    } catch (err) {
      if (err instanceof NotFoundException){
        throw err
      };
    }
  }
}
