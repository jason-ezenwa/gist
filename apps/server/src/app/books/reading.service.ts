import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { SessionBook, SessionChapter } from '@gist/contracts';
import { ClientSession, Model, Types } from 'mongoose';
import { parseObjectId } from '../common/object-id';
import { StorageService } from '../storage/storage.service';
import { buildStorageFolder } from '../storage/storage.utils';
import { Book, BookDocument } from './book.schema';
import { COVER_PURPOSE, COVER_URL_TTL_MS } from './books.constants';
import { bookNotFound, chapterNotFound } from './books.errors';
import { Chapter, ChapterDocument } from './chapter.schema';
import { WITHOUT_TEXT } from './reading.constants';
import type { ReadChapter, ShelfChapter } from './reading.types';

// Every read is scoped to the reader, and chapters to books on their shelf.
@Injectable()
export class ReadingService {
  constructor(
    @InjectModel(Book.name) private readonly bookModel: Model<BookDocument>,
    @InjectModel(Chapter.name)
    private readonly chapterModel: Model<ChapterDocument>,
    private readonly storageService: StorageService,
  ) {}

  // 404 unless the book is the reader's and on their shelf.
  async findBook(userId: string, bookId: string): Promise<BookDocument> {
    const id = parseObjectId(bookId);

    const book =
      id &&
      (await this.bookModel.findOne({
        _id: id,
        user: new Types.ObjectId(userId),
        status: 'on-shelf',
      }));

    if (!book) throw bookNotFound();

    return book;
  }

  // A chapter of one of the reader's books, without its text; 404 otherwise.
  async findChapter(
    userId: string,
    bookId: string,
    chapterId: string,
  ): Promise<ShelfChapter> {
    const book = await this.findBook(userId, bookId);
    const id = parseObjectId(chapterId);

    const chapter =
      id &&
      (await this.chapterModel
        .findOne({ _id: id, book: book._id }, WITHOUT_TEXT)
        .lean());

    if (!chapter) throw chapterNotFound();

    return { book, chapter };
  }

  // Writes to the chapter inside `transaction`, so a concurrent removal of
  // its book conflicts with it. False when the chapter is gone.
  async holdChapter(
    chapterId: Types.ObjectId,
    transaction: ClientSession,
  ): Promise<boolean> {
    const { matchedCount } = await this.chapterModel.updateOne(
      { _id: chapterId },
      { $set: { updatedAt: new Date() } },
      { session: transaction },
    );

    return matchedCount > 0;
  }

  // Chapters removed with their book no longer count.
  countFinishedSince(userId: string, start: Date): Promise<number> {
    return this.chapterModel.countDocuments({
      user: new Types.ObjectId(userId),
      finishedAt: { $gte: start },
    });
  }

  chapterText(
    chapterId: Types.ObjectId,
  ): Promise<Pick<Chapter, 'text'> | null> {
    return this.chapterModel.findById(chapterId, { text: 1 }).lean();
  }

  // Reading order, without text.
  finishedChapters(
    userId: string,
    bookId: string,
  ): Promise<Omit<ReadChapter, 'text'>[]> {
    return this.chapterModel
      .find(this.finishedFilter(userId, bookId), WITHOUT_TEXT)
      .sort({ position: 1 })
      .lean();
  }

  // Null unless the reader has finished the chapter at `position`.
  finishedChapterAt(
    userId: string,
    bookId: string,
    position: number,
  ): Promise<ReadChapter | null> {
    return this.chapterModel
      .findOne({ ...this.finishedFilter(userId, bookId), position })
      .lean();
  }

  // The books and chapters chats are about, keyed by id.
  async chatSubjects(
    bookIds: Types.ObjectId[],
    chapterIds: Types.ObjectId[],
  ): Promise<{
    books: Map<string, SessionBook>;
    chapters: Map<string, SessionChapter>;
  }> {
    const [books, chapters] = await Promise.all([
      this.bookModel.find({ _id: { $in: bookIds } }),
      this.chapterModel
        .find({ _id: { $in: chapterIds } }, { marker: 1, name: 1 })
        .lean(),
    ]);

    const bookEntries = await Promise.all(
      books.map(async (book): Promise<[string, SessionBook]> => [
        book.id,
        {
          id: book.id,
          title: book.title,
          author: book.author,
          coverUrl: await this.coverUrl(book),
        },
      ]),
    );

    return {
      books: new Map(bookEntries),
      chapters: new Map(
        chapters.map((chapter) => [
          chapter._id.toString(),
          {
            id: chapter._id.toString(),
            marker: chapter.marker,
            name: chapter.name,
          },
        ]),
      ),
    };
  }

  async coverUrl(book: BookDocument): Promise<string | null> {
    if (!book.coverKey) return null;

    const stage = book.status === 'on-shelf' ? 'users' : 'pending';

    const folder = buildStorageFolder(
      stage,
      book.user.toString(),
      COVER_PURPOSE,
    );

    return this.storageService.getSignedUrl(
      `${folder}/${book.coverKey.key}`,
      COVER_URL_TTL_MS,
    );
  }

  private finishedFilter(userId: string, bookId: string) {
    return {
      user: new Types.ObjectId(userId),
      book: new Types.ObjectId(bookId),
      finishedAt: { $exists: true },
    };
  }
}
