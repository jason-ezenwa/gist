import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ProfileGateModule } from '../profile/profile-gate.module';
import { StorageModule } from '../storage/storage.module';
import { AnalysisModule } from './analysis/analysis.module';
import { Book, BookSchema } from './book.schema';
import { BooksController } from './books.controller';
import { BooksService } from './books.service';
import { Chapter, ChapterSchema } from './chapter.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Book.name, schema: BookSchema },
      { name: Chapter.name, schema: ChapterSchema },
    ]),
    ProfileGateModule,
    StorageModule,
    AnalysisModule,
  ],
  controllers: [BooksController],
  providers: [BooksService],
})
export class BooksModule {}
