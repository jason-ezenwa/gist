import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import {
  BOOK_FORMATS,
  BOOK_KINDS,
  BOOK_STATUSES,
  GENRE_VALUES,
  type BookFormat,
  type BookKind,
  type BookStatus,
  type Genre,
  type UploadedFileRef,
} from '@gist/contracts';
import { HydratedDocument, Types } from 'mongoose';
import { FILE_REF } from './books.constants';

// A draft until "Add to my shelf"; an unconfirmed draft expires with its chapters.
@Schema({ timestamps: true, collection: 'books' })
export class Book {
  @Prop({ required: true, type: Types.ObjectId, ref: 'User' })
  user: Types.ObjectId;

  @Prop({ required: true, type: String, enum: BOOK_STATUSES })
  status: BookStatus;

  // Drafts only; the TTL index removes the book once it passes.
  @Prop({ type: Date })
  expiresAt?: Date;

  @Prop({ required: true, type: String })
  title: string;

  @Prop({ required: true, type: String })
  author: string;

  @Prop({ required: true, type: String, enum: BOOK_KINDS })
  kind: BookKind;

  @Prop({ required: true, type: [{ type: String, enum: GENRE_VALUES }] })
  genres: Genre[];

  // A hint for a recap's tone.
  @Prop({ required: true, type: String })
  mood: string;

  @Prop({ required: true, type: String, enum: BOOK_FORMATS })
  format: BookFormat;

  // Under pending/ while a draft, committed when added to the shelf.
  @Prop({ required: true, type: FILE_REF, _id: false })
  fileKey: UploadedFileRef;

  // SHA-256 hex of the file's bytes.
  @Prop({ required: true, type: String })
  fileHash: string;

  // None means the app draws a generated cover.
  @Prop({ type: FILE_REF, _id: false })
  coverKey?: UploadedFileRef;

  @Prop({ required: true, type: Number })
  chapterCount: number;

  @Prop({ type: Date })
  addedToShelfAt?: Date;

  // Picks the book for Reading now.
  @Prop({ type: Date })
  lastChapterFinishedAt?: Date;

  createdAt: Date;
  updatedAt: Date;
}

export type BookDocument = HydratedDocument<Book>;
export const BookSchema = SchemaFactory.createForClass(Book);
