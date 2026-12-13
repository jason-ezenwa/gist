import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import {
  CHAPTER_MARKER_MAX_LENGTH,
  CHAPTER_NAME_MAX_LENGTH,
} from '@gist/contracts';
import { HydratedDocument, Types } from 'mongoose';

// Its own collection, so the shelf never loads chapter text.
@Schema({ timestamps: true, collection: 'chapters' })
export class Chapter {
  @Prop({ required: true, type: Types.ObjectId, ref: 'Book' })
  book: Types.ObjectId;

  @Prop({ required: true, type: Types.ObjectId, ref: 'User' })
  user: Types.ObjectId;

  // 1…N in reading order. Never shown: a prologue would shift every number.
  @Prop({ required: true, type: Number })
  position: number;

  // The circle's text, such as "7" or "Pro".
  @Prop({ required: true, type: String, maxlength: CHAPTER_MARKER_MAX_LENGTH })
  marker: string;

  // As said in "I’ve finished …", such as "chapter 7" or "the prologue".
  @Prop({ required: true, type: String, maxlength: CHAPTER_NAME_MAX_LENGTH })
  name: string;

  // The book's own heading.
  @Prop({ required: true, type: String })
  heading: string;

  @Prop({ type: String })
  part?: string;

  @Prop({ required: true, type: String })
  text: string;

  @Prop({ required: true, type: Number })
  wordCount: number;

  @Prop({ type: Date })
  finishedAt?: Date;

  // The book's while it is a draft: a TTL doesn't cascade.
  @Prop({ type: Date })
  expiresAt?: Date;

  createdAt: Date;
  updatedAt: Date;
}

export type ChapterDocument = HydratedDocument<Chapter>;
export const ChapterSchema = SchemaFactory.createForClass(Chapter);
