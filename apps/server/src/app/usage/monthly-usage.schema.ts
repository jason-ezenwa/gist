import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

// What a reader used in one UTC calendar month. Only ever counts up, so
// removing a book never gives back what its chapters and chats used.
@Schema({ timestamps: true, collection: 'monthly-usage' })
export class MonthlyUsage {
  @Prop({ required: true, type: Types.ObjectId, ref: 'User' })
  user: Types.ObjectId;

  // The month's first moment, UTC.
  @Prop({ required: true, type: Date })
  month: Date;

  @Prop({ required: true, type: Number, default: 0 })
  chaptersFinished: number;

  @Prop({ required: true, type: Number, default: 0 })
  sessionsCreated: number;

  createdAt: Date;
  updatedAt: Date;
}

export type MonthlyUsageDocument = HydratedDocument<MonthlyUsage>;
export const MonthlyUsageSchema = SchemaFactory.createForClass(MonthlyUsage);
