import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';
import type { StoredProfileAnswers } from './profile.types';

// One per user; having one is what lets a user past onboarding.
@Schema({ timestamps: true, collection: 'profiles', minimize: false })
export class Profile {
  @Prop({ required: true, type: Types.ObjectId, ref: 'User' })
  user: Types.ObjectId;

  // Keyed by PROFILE_FIELDS; a file answer is its committed file.
  @Prop({ required: true, type: MongooseSchema.Types.Mixed })
  answers: StoredProfileAnswers;

  createdAt: Date;
  updatedAt: Date;
}

export type ProfileDocument = HydratedDocument<Profile>;
export const ProfileSchema = SchemaFactory.createForClass(Profile);
