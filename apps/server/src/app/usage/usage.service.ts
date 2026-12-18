import { HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type {
  MonthlyChapterLimitError,
  MonthlySessionLimitError,
  UsageCount,
  UsageResponse,
} from '@gist/contracts';
import { ClientSession, Model, Types } from 'mongoose';
import { isDuplicateKeyError } from '../../lib/mongo-errors/mongo-errors';
import {
  MonthlyUsage,
  MonthlyUsageDocument,
} from './monthly-usage.schema';
import { USAGE_CAPS } from './usage.constants';
import type { UsageKind } from './usage.types';
import { monthlyPeriod } from './usage.utils';

@Injectable()
export class UsageService {
  private readonly logger = new Logger(UsageService.name);

  constructor(
    @InjectModel(MonthlyUsage.name)
    private readonly usageModel: Model<MonthlyUsageDocument>,
  ) {}

  // Counts a finish or new chat, else throws the 429; two at once conflict, so the
  // cap holds. First in the transaction, so its snapshot sees the month's document.
  async take(
    userId: string,
    kind: UsageKind,
    transaction: ClientSession,
  ): Promise<void> {
    const { field, limit } = USAGE_CAPS[kind];
    const { start, resetsAt } = monthlyPeriod(new Date());
    const user = new Types.ObjectId(userId);

    await this.ensureMonth(user, start);

    const { modifiedCount } = await this.usageModel.updateOne(
      { user, month: start, [field]: { $lt: limit } },
      { $inc: { [field]: 1 } },
      { session: transaction },
    );

    if (modifiedCount > 0) return;

    this.logger.warn('Monthly usage limit reached', { userId, kind, limit });

    throw this.limitError(kind, { used: limit, limit, resetsAt });
  }

  async usage(userId: string): Promise<UsageResponse> {
    const { start, resetsAt } = monthlyPeriod(new Date());

    const month = await this.usageModel
      .findOne({ user: new Types.ObjectId(userId), month: start })
      .lean();

    const count = (kind: UsageKind): UsageCount => ({
      used: month?.[USAGE_CAPS[kind].field] ?? 0,
      limit: USAGE_CAPS[kind].limit,
      resetsAt: resetsAt.toISOString(),
    });

    return { sessions: count('sessions'), chapters: count('chapters') };
  }

  // Outside the transaction, so the month's document exists before any
  // transaction reads it. Two first takes at once make one.
  private async ensureMonth(user: Types.ObjectId, month: Date): Promise<void> {
    try {
      await this.usageModel.updateOne(
        { user, month },
        { $setOnInsert: { chaptersFinished: 0, sessionsCreated: 0 } },
        { upsert: true },
      );
    } catch (error) {
      if (!isDuplicateKeyError(error)) throw error;
    }
  }

  private limitError(
    kind: UsageKind,
    usage: { used: number; limit: number; resetsAt: Date },
  ): HttpException {
    const body: MonthlyChapterLimitError | MonthlySessionLimitError = {
      code: USAGE_CAPS[kind].code,
      message: USAGE_CAPS[kind].message,
      used: usage.used,
      limit: usage.limit,
      resetsAt: usage.resetsAt.toISOString(),
    };

    return new HttpException(
      { statusCode: HttpStatus.TOO_MANY_REQUESTS, ...body },
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }
}
