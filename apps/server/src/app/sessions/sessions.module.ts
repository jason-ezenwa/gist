import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AiModule } from '../ai/ai.module';
import { ReadingModule } from '../books/reading.module';
import { RecapsModule } from '../books/recaps/recaps.module';
import { ProfileGateModule } from '../profile/profile-gate.module';
import { ProfileModule } from '../profile/profile.module';
import { AgentToolsFactory } from './agent/agent-tools.factory';
import { AgentService } from './agent/agent.service';
import { ChapterSessionController } from './chapter-session.controller';
import { Message, MessageSchema } from './message.schema';
import { AgentSession, AgentSessionSchema } from './session.schema';
import { SessionsController } from './sessions.controller';
import { SessionsService } from './sessions.service';
import { TurnLockReset } from './turn-lock-reset';
import { UsageController } from './usage.controller';

// Reads books through ReadingModule and RecapsModule and never imports
// BooksModule, which imports this one to remove a book's chats.
@Module({
  imports: [
    MongooseModule.forFeature([
      { name: AgentSession.name, schema: AgentSessionSchema },
      { name: Message.name, schema: MessageSchema },
    ]),
    AiModule,
    ProfileGateModule,
    ProfileModule,
    ReadingModule,
    RecapsModule,
  ],
  controllers: [SessionsController, ChapterSessionController, UsageController],
  providers: [SessionsService, AgentService, AgentToolsFactory, TurnLockReset],
  exports: [SessionsService],
})
export class SessionsModule {}
