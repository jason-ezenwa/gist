import type { Types } from 'mongoose';
import type { BookDocument } from './book.schema';
import type { Chapter } from './chapter.schema';

export type ReadChapter = Chapter & { _id: Types.ObjectId };

export type ShelfChapter = {
  book: BookDocument;
  chapter: Omit<ReadChapter, 'text'>;
};
