import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import {
  RECAP_STATUSES,
  type RecapMessage,
  type RecapStatus,
} from '@gist/contracts';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';

// One per finished chapter. `cast`, `messages` and `preview` are set once ready.
@Schema({ timestamps: true, collection: 'recaps' })
export class Recap {
  @Prop({ required: true, type: Types.ObjectId, ref: 'User' })
  user: Types.ObjectId;

  @Prop({ required: true, type: Types.ObjectId, ref: 'Book' })
  book: Types.ObjectId;

  @Prop({ required: true, type: Types.ObjectId, ref: 'Chapter' })
  chapter: Types.ObjectId;

  // The chapter's, so the chat's tools find a recap by position.
  @Prop({ required: true, type: Number })
  position: number;

  @Prop({ required: true, type: String, enum: RECAP_STATUSES })
  status: RecapStatus;

  @Prop({ type: [String], default: undefined })
  cast?: string[];

  @Prop({ type: [MongooseSchema.Types.Mixed], default: undefined })
  messages?: RecapMessage[];

  @Prop({ type: [Number], default: undefined })
  preview?: number[];

  createdAt: Date;
  updatedAt: Date;
}

export type RecapDocument = HydratedDocument<Recap>;
export const RecapSchema = SchemaFactory.createForClass(Recap);
