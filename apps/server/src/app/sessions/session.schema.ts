import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

// A chat about a book. `sessions` is Better Auth's, so agent sessions have
// their own name.
@Schema({ timestamps: true, collection: 'agent-sessions' })
export class AgentSession {
  @Prop({ required: true, type: Types.ObjectId, ref: 'User' })
  user: Types.ObjectId;

  @Prop({ required: true, type: Types.ObjectId, ref: 'Book' })
  book: Types.ObjectId;

  // Set for a chapter's chat; a whole-book chat would have none.
  @Prop({ type: Types.ObjectId, ref: 'Chapter' })
  chapter?: Types.ObjectId;

  @Prop({ required: true, type: Number, default: 0 })
  userMessageCount: number;

  // The turn lock: set while a turn runs.
  @Prop({ type: Date, default: null })
  turnStartedAt: Date | null;

  // Moves on with every turn, so the Chats tab sorts by it.
  createdAt: Date;
  updatedAt: Date;
}

export type AgentSessionDocument = HydratedDocument<AgentSession>;

export const AgentSessionSchema = SchemaFactory.createForClass(AgentSession);
