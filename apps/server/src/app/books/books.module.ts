import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ProfileGateModule } from '../profile/profile-gate.module';
import { SessionsModule } from '../sessions/sessions.module';
import { StorageModule } from '../storage/storage.module';
import { UsageModule } from '../usage/usage.module';
import { AnalysisModule } from './analysis/analysis.module';
import { Book, BookSchema } from './book.schema';
import { BooksController } from './books.controller';
import { BooksService } from './books.service';
import { Chapter, ChapterSchema } from './chapter.schema';
import { ReadingModule } from './reading.module';
import { RecapsModule } from './recaps/recaps.module';

// Sits above recaps and sessions: they never import it.
@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Book.name, schema: BookSchema },
      { name: Chapter.name, schema: ChapterSchema },
    ]),
    ProfileGateModule,
    StorageModule,
    AnalysisModule,
    ReadingModule,
    RecapsModule,
    SessionsModule,
    UsageModule,
  ],
  controllers: [BooksController],
  providers: [BooksService],
})
export class BooksModule {}
