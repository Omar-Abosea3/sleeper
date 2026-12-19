import { AbstractEntity } from "@app/common";
import { Column, Entity } from "typeorm";

export enum ReservationStatus {
  PENDING = 'pending',
  CONFIRMED = 'confirmed',
  CANCELLED = 'cancelled',
}

@Entity()
export class Reservation extends AbstractEntity<Reservation> {
    @Column()
    timestamp:Date;
    @Column()
    startDate:Date;
    @Column()
    endDate:Date;
    @Column()
    userId:number;
    @Column({nullable:true})
    invoiceId?:string;
    @Column()
    amount:number;
    @Column({nullable:true})
    checkoutSessionId?:string;
    @Column({ type:'enum', enum:ReservationStatus ,default:ReservationStatus.PENDING})
    status:ReservationStatus;
};

