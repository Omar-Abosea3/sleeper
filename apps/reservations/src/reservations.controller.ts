import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, UsePipes, ValidationPipe } from '@nestjs/common';
import { ReservationsService } from './reservations.service.js';
import { CreateReservationDto } from './dto/create-reservation.dto.js';
import { UpdateReservationDto } from './dto/update-reservation.dto.js';
import {CurrentUser, JwtAuthGuard,PAYMENT_FAILED_EVENT,PAYMENT_SUCCEEDED_EVENT,PaymentFailedDto,PaymentSucceededDto,Roles,type UserDto} from "@app/common";
import { EventPattern, Payload } from '@nestjs/microservices';

@Controller('reservations')
export class ReservationsController {
  constructor(private readonly reservationsService: ReservationsService) {}
  
  @UseGuards(JwtAuthGuard)
  @Post()
  async create(@Body() createReservationDto: CreateReservationDto , @CurrentUser() user:UserDto) {
    return this.reservationsService.create(createReservationDto , user);
  }

  @UseGuards(JwtAuthGuard)
  @Get()
  async findAll() {
    return this.reservationsService.findAll();
  }

  @UseGuards(JwtAuthGuard)
  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.reservationsService.findOne(id);
  }

  @UseGuards(JwtAuthGuard)
  @Patch(':id')
  async update(@Param('id') id: string, @Body() updateReservationDto: UpdateReservationDto) {
    return this.reservationsService.update(id, updateReservationDto);
  }

  @UseGuards(JwtAuthGuard)
  @Delete(':id')
  @Roles('Admin')
  async remove(@Param('id') id: string) {
    return this.reservationsService.remove(id);
  }

  @EventPattern(PAYMENT_SUCCEEDED_EVENT)
  @UsePipes(new ValidationPipe())
  async handlePaymentSucceeded(@Payload() payload:PaymentSucceededDto){
    return this.reservationsService.handlePaymentSucceeded(payload);
  }
   @EventPattern(PAYMENT_FAILED_EVENT)
  @UsePipes(new ValidationPipe())
  async handlePaymentFaild(@Payload() payload:PaymentFailedDto){
    return this.reservationsService.handlePaymentFaild(payload);
  }
}
