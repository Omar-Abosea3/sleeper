import { AbstractDocument } from "@app/common";
import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";

export enum ReservationStatus {
  PENDING = 'pending',
  CONFIRMED = 'confirmed',
  CANCELLED = 'cancelled',
}

@Schema({versionKey:false})
export class ReservationDocument extends AbstractDocument {
    @Prop()
    timestamp:Date;
    @Prop()
    startDate:Date;
    @Prop()
    endDate:Date;
    @Prop()
    userId:string;
    @Prop()
    invoiceId?:string;
    @Prop()
    amount:number;
    @Prop()
    checkoutSessionId?:string;
    @Prop({ type:String, enum:ReservationStatus ,default:ReservationStatus.PENDING})
    status:ReservationStatus;
};

export const ReservationSchema = SchemaFactory.createForClass(ReservationDocument);
