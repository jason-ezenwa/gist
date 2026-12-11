import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { GENRE_VALUES, RECAP_STYLE_VALUES } from '@gist/contracts';
import type { Genre, RecapStyle } from '@gist/contracts';
import { HydratedDocument, Types } from 'mongoose';

// One per user; having one is what lets a reader past onboarding.
@Schema({ timestamps: true, collection: 'profiles' })
export class Profile {
  @Prop({ required: true, type: Types.ObjectId, ref: 'User' })
  user: Types.ObjectId;

  // The genres the reader has been reading lately; at least one.
  @Prop({
    required: true,
    type: [{ type: String, enum: GENRE_VALUES }],
    validate: {
      validator: (genres: Genre[]) => genres.length > 0,
      message: 'genres must not be empty',
    },
  })
  genres: Genre[];

  // A tilt on each chapter's own voice when Gist recaps it.
  @Prop({ required: true, type: String, enum: RECAP_STYLE_VALUES })
  recapStyle: RecapStyle;

  createdAt: Date;
  updatedAt: Date;
}

export type ProfileDocument = HydratedDocument<Profile>;
export const ProfileSchema = SchemaFactory.createForClass(Profile);
