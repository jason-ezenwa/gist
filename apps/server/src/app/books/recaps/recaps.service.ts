import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { ChapterRecapSummary, RecapResponse } from '@gist/contracts';
import { ClientSession, Model, Types } from 'mongoose';
import { errorName } from '../../common/error-name';
import { ProfileService } from '../../profile/profile.service';
import type { Chapter } from '../chapter.schema';
import { ReadingService } from '../reading.service';
import { RecapWriterService } from './recap-writer.service';
import { Recap, RecapDocument } from './recap.schema';
import { recapError } from './recaps.errors';
import type { ReadyRecap, RecapLogContext } from './recaps.types';
import {
  castSoFar,
  readyOutput,
  toRecapResponse,
  toRecapSummary,
} from './recaps.utils';

// A recap is written once, in the background, when its chapter is finished.
// Logs carry ids and counts only, never the chapter or the recap.
@Injectable()
export class RecapsService {
  private readonly logger = new Logger(RecapsService.name);

  constructor(
    @InjectModel(Recap.name) private readonly recapModel: Model<RecapDocument>,
    private readonly readingService: ReadingService,
    private readonly profileService: ProfileService,
    private readonly recapWriter: RecapWriterService,
  ) {}

  // In the transaction that finishes the chapter. Start writing once it commits.
  async create(
    chapter: Pick<Chapter, 'user' | 'book' | 'position'> & {
      _id: Types.ObjectId;
    },
    transaction: ClientSession,
  ): Promise<RecapDocument> {
    const recap = new Recap();
    recap.user = chapter.user;
    recap.book = chapter.book;
    recap.chapter = chapter._id;
    recap.position = chapter.position;
    recap.status = 'writing';

    return new this.recapModel(recap).save({ session: transaction });
  }

  // Not awaited: the reader polls the recap until it is ready or failed.
  startWriting(recap: RecapDocument): void {
    const context = this.logContext(recap);

    this.logger.log('Recap writing', context);

    void this.write(recap, context).catch(async (error: unknown) => {
      this.logger.error('Recap writing crashed', {
        ...context,
        error: errorName(error),
      });

      await this.finish(recap._id, { status: 'failed' }).catch(
        (failed: unknown) =>
          this.logger.error('Recap not marked failed', {
            ...context,
            error: errorName(failed),
          }),
      );
    });
  }

  // 404 for an unknown or unfinished chapter.
  async get(
    userId: string,
    bookId: string,
    chapterId: string,
  ): Promise<RecapResponse> {
    return toRecapResponse(
      await this.findForChapter(userId, bookId, chapterId),
    );
  }

  // "Try again": only a failed recap is written again.
  async retry(
    userId: string,
    bookId: string,
    chapterId: string,
  ): Promise<RecapResponse> {
    const { _id } = await this.findForChapter(userId, bookId, chapterId);

    const recap = await this.recapModel.findOneAndUpdate(
      { _id, status: 'failed' },
      { $set: { status: 'writing' } },
      { returnDocument: 'after' },
    );

    if (!recap) {
      throw recapError(
        'recap-not-failed',
        'Only a failed recap can be tried again',
      );
    }

    this.logger.log('Recap retry requested', this.logContext(recap));
    this.startWriting(recap);

    return toRecapResponse(recap);
  }

  // Keyed by chapter id.
  async summaries(
    chapterIds: Types.ObjectId[],
  ): Promise<Map<string, ChapterRecapSummary>> {
    const recaps = await this.recapModel
      .find({ chapter: { $in: chapterIds } })
      .lean();

    return new Map(
      recaps.map((recap) => [recap.chapter.toString(), toRecapSummary(recap)]),
    );
  }

  async isReady(chapterId: Types.ObjectId): Promise<boolean> {
    return Boolean(
      await this.recapModel.exists({ chapter: chapterId, status: 'ready' }),
    );
  }

  // Reading order.
  async readyRecaps(userId: string, bookId: string): Promise<ReadyRecap[]> {
    const recaps = await this.recapModel
      .find(this.readyFilter(userId, bookId), this.readyFields())
      .sort({ position: 1 })
      .lean();

    return recaps.flatMap((recap) => {
      const ready = readyOutput(recap);
      return ready ? [{ position: recap.position, ...ready }] : [];
    });
  }

  async readyRecapAt(
    userId: string,
    bookId: string,
    position: number,
  ): Promise<ReadyRecap | null> {
    const recap = await this.recapModel
      .findOne(
        { ...this.readyFilter(userId, bookId), position },
        this.readyFields(),
      )
      .lean();

    const ready = recap && readyOutput(recap);

    return ready ? { position, ...ready } : null;
  }

  async removeForBook(
    bookId: Types.ObjectId,
    transaction: ClientSession,
  ): Promise<void> {
    await this.recapModel.deleteMany(
      { book: bookId },
      { session: transaction },
    );
  }

  // A restart kills every recap being written. Assumes a single server
  // instance. Returns the recaps it marked failed.
  async failWriting(): Promise<RecapLogContext[]> {
    const writing = await this.recapModel
      .find({ status: 'writing' }, { user: 1, book: 1, chapter: 1 })
      .lean();

    if (writing.length === 0) return [];

    await this.recapModel.updateMany(
      { _id: { $in: writing.map(({ _id }) => _id) }, status: 'writing' },
      { $set: { status: 'failed' } },
    );

    return writing.map((recap) => this.logContext(recap));
  }

  private async write(
    recap: RecapDocument,
    context: RecapLogContext,
  ): Promise<void> {
    const userId = recap.user.toString();

    const [chapter, profile, ready] = await Promise.all([
      this.readingService.chapterText(recap.chapter),
      this.profileService.findByUserId(userId),
      this.readyRecaps(userId, recap.book.toString()),
    ]);

    // Expected when the book is removed while its recap is being written.
    if (!chapter || !profile) {
      await this.finish(recap._id, { status: 'failed' });

      this.logger.warn('Recap not written: its source is gone', {
        ...context,
        chapterMissing: !chapter,
        profileMissing: !profile,
      });

      return;
    }

    const earlier = ready.filter(({ position }) => position < recap.position);

    const written = await this.recapWriter.write(
      {
        chapterText: chapter.text,
        castSoFar: castSoFar(earlier),
        recapStyle: profile.recapStyle,
      },
      context,
    );

    const log = { ...context, attempt: written.attempt, ...written.usage };

    if (!written.ok) {
      await this.finish(recap._id, { status: 'failed' });
      this.logger.warn('Recap failed', log);
      return;
    }

    const { cast, messages, preview } = written.recap;
    await this.finish(recap._id, { status: 'ready', cast, messages, preview });
    this.logger.log('Recap ready', log);
  }

  // Only a recap still being written changes, so a reset one stays failed.
  private async finish(
    recapId: Types.ObjectId,
    fields: Partial<Pick<Recap, 'status' | 'cast' | 'messages' | 'preview'>>,
  ): Promise<void> {
    await this.recapModel.updateOne(
      { _id: recapId, status: 'writing' },
      { $set: fields },
    );
  }

  private async findForChapter(
    userId: string,
    bookId: string,
    chapterId: string,
  ): Promise<RecapDocument> {
    const { chapter } = await this.readingService.findChapter(
      userId,
      bookId,
      chapterId,
    );

    const recap = await this.recapModel.findOne({ chapter: chapter._id });
    if (!recap) throw new NotFoundException('Recap not found');

    return recap;
  }

  private readyFilter(userId: string, bookId: string) {
    return {
      user: new Types.ObjectId(userId),
      book: new Types.ObjectId(bookId),
      status: 'ready' as const,
    };
  }

  private readyFields() {
    return {
      position: 1,
      status: 1,
      cast: 1,
      messages: 1,
      preview: 1,
    } as const;
  }

  private logContext(
    recap: Pick<Recap, 'user' | 'book' | 'chapter'>,
  ): RecapLogContext {
    return {
      userId: recap.user.toString(),
      bookId: recap.book.toString(),
      chapterId: recap.chapter.toString(),
    };
  }
}
