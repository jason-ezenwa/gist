import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { StorageModule } from '../storage/storage.module';
import { Book, BookSchema } from './book.schema';
import { Chapter, ChapterSchema } from './chapter.schema';
import { ReadingService } from './reading.service';

// Books' reads for recaps and chats, in its own Nest module so they never
// import BooksModule, which imports them.
@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Book.name, schema: BookSchema },
      { name: Chapter.name, schema: ChapterSchema },
    ]),
    StorageModule,
  ],
  providers: [ReadingService],
  exports: [ReadingService],
})
export class ReadingModule {}
