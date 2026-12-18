import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import {
  CHAPTER_LIMITS,
  SESSION_LIMITS,
  type MonthlySessionLimitError,
  type SessionDetail,
  type SessionPage,
  type SessionSummary,
  type UsageResponse,
} from '@gist/contracts';
import type { UIMessage } from 'ai';
import { ClientSession, Connection, Model, Types } from 'mongoose';
import { ReadingService } from '../books/reading.service';
import { recapError } from '../books/recaps/recaps.errors';
import { RecapsService } from '../books/recaps/recaps.service';
import { parseObjectId } from '../common/object-id';
import { isDuplicateKeyError } from '../../lib/mongo-errors/mongo-errors';
import type { ListSessionsDto } from './dto/list-sessions.dto';
import type { TurnMessageDto } from './dto/run-turn.dto';
import { Message, MessageDocument, MessageUsage } from './message.schema';
import { AgentSession, AgentSessionDocument } from './session.schema';
import { sessionError, turnRunningError } from './session-errors';
import type {
  ChatSubjects,
  ClaimedLock,
  ClaimedTurn,
  MessageRole,
} from './sessions.types';
import {
  lastMessageOf,
  monthlyPeriod,
  toSessionDetail,
  toSessionSummary,
} from './sessions.utils';

@Injectable()
export class SessionsService {
  private readonly logger = new Logger(SessionsService.name);

  constructor(
    @InjectModel(AgentSession.name)
    private readonly sessionModel: Model<AgentSessionDocument>,
    @InjectModel(Message.name)
    private readonly messageModel: Model<MessageDocument>,
    @InjectConnection() private readonly connection: Connection,
    private readonly readingService: ReadingService,
    private readonly recapsService: RecapsService,
  ) {}

  // The chapter's chat. 404 until it is created.
  async getForChapter(
    userId: string,
    bookId: string,
    chapterId: string,
  ): Promise<SessionDetail> {
    const { chapter } = await this.readingService.findChapter(
      userId,
      bookId,
      chapterId,
    );

    const session = await this.sessionModel.findOne({
      ...this.ownedBy(userId),
      chapter: chapter._id,
    });

    if (!session) throw new NotFoundException('Session not found');

    return this.toDetail(session);
  }

  // "Join the chat": once the recap is ready, and only once per chapter.
  // A new chat counts against the monthly cap and starts with no messages.
  async createForChapter(
    userId: string,
    bookId: string,
    chapterId: string,
  ): Promise<{ created: boolean; session: SessionDetail }> {
    const { book, chapter } = await this.readingService.findChapter(
      userId,
      bookId,
      chapterId,
    );

    const filter = { ...this.ownedBy(userId), chapter: chapter._id };
    const existing = await this.sessionModel.findOne(filter);

    if (existing) {
      return { created: false, session: await this.toDetail(existing) };
    }

    if (!(await this.recapsService.isReady(chapter._id))) {
      throw recapError(
        'recap-not-ready',
        "This chapter's recap isn't ready yet",
      );
    }

    await this.assertUnderMonthlyCap(userId);

    const session = new AgentSession();
    session.user = new Types.ObjectId(userId);
    session.book = book._id;
    session.chapter = chapter._id;
    session.userMessageCount = 0;
    session.turnStartedAt = null;

    try {
      // Writing to the chapter in the same transaction makes a book removal
      // running at once conflict with this insert, so no chat outlives its book.
      const created = await this.connection.transaction(async (transaction) => {
        const saved = await new this.sessionModel(session).save({
          session: transaction,
        });

        if (
          !(await this.readingService.holdChapter(chapter._id, transaction))
        ) {
          throw new NotFoundException('Book not found');
        }

        return saved;
      });

      this.logger.log('Agent session created', {
        userId,
        sessionId: created.id,
        bookId: book.id,
        chapterId: chapter._id.toString(),
      });

      return { created: true, session: await this.toDetail(created) };
    } catch (error) {
      // Joined twice at once: the unique index kept one.
      if (!isDuplicateKeyError(error)) throw error;

      const winner = await this.sessionModel.findOne(filter);
      if (!winner) throw error;

      return { created: false, session: await this.toDetail(winner) };
    }
  }

  // The Chats tab: latest activity first; ties fall back to the id, so pages
  // never skip or repeat a session.
  async list(userId: string, query: ListSessionsDto): Promise<SessionPage> {
    const limit = query.limit ?? SESSION_LIMITS.sessionsPageSize;

    const sessions = await this.sessionModel
      .find({
        ...this.ownedBy(userId),
        ...(query.bookId && { book: new Types.ObjectId(query.bookId) }),
        ...(query.cursor ? await this.afterCursor(userId, query.cursor) : {}),
      })
      .sort({ updatedAt: -1, _id: -1 })
      .limit(limit + 1);

    const page = sessions.slice(0, limit);

    const [subjects, lastMessages] = await Promise.all([
      this.subjectsOf(page),
      this.lastMessages(page.map((session) => session._id)),
    ]);

    const items = page.flatMap((session) => {
      const summary = toSessionSummary(
        session,
        subjects,
        lastMessages.get(session.id) ?? null,
      );

      return summary ? [summary] : [];
    });

    return {
      items,
      nextCursor: sessions.length > limit ? page[page.length - 1].id : null,
    };
  }

  private async afterCursor(userId: string, cursor: string) {
    const last = await this.sessionModel
      .findOne({ _id: cursor, ...this.ownedBy(userId) })
      .select('updatedAt');

    if (!last) throw new BadRequestException('Unknown cursor');

    return {
      $or: [
        { updatedAt: { $lt: last.updatedAt } },
        { updatedAt: last.updatedAt, _id: { $lt: last._id } },
      ],
    };
  }

  async get(userId: string, sessionId: string): Promise<SessionDetail> {
    return this.toDetail(await this.findOwned(userId, sessionId));
  }

  // 404 unless the session is the user's.
  async assertOwned(userId: string, sessionId: string): Promise<void> {
    await this.findOwned(userId, sessionId);
  }

  // With its book: every chat about it and their messages.
  async removeForBook(
    bookId: Types.ObjectId,
    transaction: ClientSession,
  ): Promise<void> {
    const sessions = await this.sessionModel
      .find({ book: bookId }, { _id: 1 })
      .session(transaction);

    const ids = sessions.map((session) => session._id);

    await this.messageModel.deleteMany(
      { session: { $in: ids } },
      { session: transaction },
    );

    await this.sessionModel.deleteMany(
      { book: bookId },
      { session: transaction },
    );
  }

  async usage(userId: string): Promise<UsageResponse> {
    const { start, resetsAt } = monthlyPeriod(new Date());

    const sessions = await this.countCreatedSince(userId, start);
    const chapters = await this.readingService.countFinishedSince(userId, start);

    return {
      sessions: {
        used: sessions,
        limit: SESSION_LIMITS.sessionsPerMonth,
        resetsAt: resetsAt.toISOString(),
      },
      chapters: {
        used: chapters,
        limit: CHAPTER_LIMITS.finishedPerMonth,
        resetsAt: resetsAt.toISOString(),
      },
    };
  }

  // One atomic update takes the lock, so of two overlapping turns only one
  // runs. With a message, the same transaction counts and stores it.
  async claimTurn(
    userId: string,
    sessionId: string,
    sent: TurnMessageDto | undefined,
  ): Promise<ClaimedTurn> {
    const { _id: id } = await this.findOwned(userId, sessionId);

    // A retried request runs on the message it already stored, so the
    // message is never stored or counted twice.
    const message =
      sent &&
      !(await this.messageModel.exists({
        session: id,
        uiId: sent.id,
        role: 'user',
      }))
        ? sent
        : undefined;

    const startedAt = new Date();

    const claimed = await this.connection
      .transaction(async (transaction) => {
        const session = await this.sessionModel.findOneAndUpdate(
          {
            _id: id,
            ...this.ownedBy(userId),
            turnStartedAt: null,
            ...(message && {
              userMessageCount: { $lt: SESSION_LIMITS.userMessagesPerSession },
            }),
          },
          {
            $set: { turnStartedAt: startedAt },
            ...(message && { $inc: { userMessageCount: 1 } }),
          },
          { returnDocument: 'after', session: transaction },
        );

        if (session && message) {
          await this.insertUserMessage(session._id, message, transaction);
        }

        return session;
      })
      .catch((error: unknown) => {
        // The same message, sent twice at once: the other request has it.
        if (isDuplicateKeyError(error)) throw turnRunningError();
        throw error;
      });

    if (!claimed) {
      return this.throwTurnRefusal(userId, sessionId, Boolean(message));
    }

    const context = {
      userId,
      sessionId: claimed.id,
      bookId: claimed.book.toString(),
      chapterId: claimed.chapter?.toString() ?? null,
      startedAt,
    };

    if (message) return { ...context, messageId: message.id };

    try {
      const messageId = await this.unansweredMessageId(claimed._id);
      return { ...context, messageId };
    } catch (error) {
      await this.releaseTurn({ sessionId: claimed.id, startedAt });
      throw error;
    }
  }

  // The turn lock for other work on a session. 409 while a turn runs.
  async claimLock(sessionId: Types.ObjectId): Promise<ClaimedLock> {
    const startedAt = new Date();

    const claimed = await this.sessionModel.updateOne(
      { _id: sessionId, turnStartedAt: null },
      { $set: { turnStartedAt: startedAt } },
    );

    if (claimed.modifiedCount === 0) throw turnRunningError();

    return { sessionId: sessionId.toHexString(), startedAt };
  }

  // Only this turn's own stamp is cleared, never a later turn's.
  async releaseTurn({ sessionId, startedAt }: ClaimedLock): Promise<void> {
    await this.sessionModel.updateOne(
      { _id: new Types.ObjectId(sessionId), turnStartedAt: startedAt },
      { $set: { turnStartedAt: null } },
    );
  }

  // A restart kills any running turn. Assumes a single server instance.
  async clearTurnLocks(): Promise<number> {
    const { modifiedCount } = await this.sessionModel.updateMany(
      { turnStartedAt: { $ne: null } },
      { $set: { turnStartedAt: null } },
    );

    return modifiedCount;
  }

  async turnHistory({ sessionId }: ClaimedTurn): Promise<UIMessage[]> {
    return this.history(new Types.ObjectId(sessionId));
  }

  // Appended once, never edited. False once the chat was removed with its book;
  // writing to the session makes a removal at the same time conflict with this.
  async appendAssistantMessage(
    turn: ClaimedTurn,
    message: UIMessage,
    usage: MessageUsage,
  ): Promise<boolean> {
    const stored = new Message();
    stored.session = new Types.ObjectId(turn.sessionId);
    stored.uiId = message.id;
    stored.role = 'assistant';
    stored.parts = message.parts;
    stored.usage = usage;

    return this.connection.transaction(async (transaction) => {
      const { matchedCount } = await this.sessionModel.updateOne(
        { _id: stored.session },
        { $set: { updatedAt: new Date() } },
        { session: transaction },
      );

      if (matchedCount === 0) return false;

      await new this.messageModel(stored).save({ session: transaction });

      return true;
    });
  }

  // Takes back and uncounts the message a turn holding the lock answers,
  // unless it is the session's first. True when it was taken back.
  async withdrawUserMessage({
    sessionId,
    messageId,
  }: ClaimedTurn): Promise<boolean> {
    const session = new Types.ObjectId(sessionId);

    const first = await this.messageModel
      .findOne({ session })
      .sort({ createdAt: 1, _id: 1 })
      .select('uiId');

    if (!first || first.uiId === messageId) return false;

    return this.connection.transaction(async (transaction) => {
      const { deletedCount } = await this.messageModel.deleteOne(
        { session, uiId: messageId, role: 'user' },
        { session: transaction },
      );

      if (deletedCount === 0) return false;

      await this.sessionModel.updateOne(
        { _id: session },
        { $inc: { userMessageCount: -1 } },
        { session: transaction },
      );

      return true;
    });
  }

  private async assertUnderMonthlyCap(userId: string): Promise<void> {
    const { start, resetsAt } = monthlyPeriod(new Date());
    const used = await this.countCreatedSince(userId, start);
    const limit = SESSION_LIMITS.sessionsPerMonth;

    if (used < limit) return;

    this.logger.warn('Monthly session limit reached', { userId, used, limit });

    const body: MonthlySessionLimitError = {
      code: 'monthly-session-limit',
      message: 'You have used every session for this month',
      used,
      limit,
      resetsAt: resetsAt.toISOString(),
    };

    throw new HttpException(
      { statusCode: HttpStatus.TOO_MANY_REQUESTS, ...body },
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }

  // Sessions removed with their book no longer count.
  countCreatedSince(
    userId: string,
    start: Date,
    transaction?: ClientSession,
  ): Promise<number> {
    return this.sessionModel
      .countDocuments({
        ...this.ownedBy(userId),
        createdAt: { $gte: start },
      })
      .session(transaction ?? null);
  }

  // The claim matched nothing; the session says why. A lock released since
  // the claim still reads as a running turn, which the client can retry.
  private async throwTurnRefusal(
    userId: string,
    sessionId: string,
    countsMessage: boolean,
  ): Promise<never> {
    const session = await this.findOwned(userId, sessionId);

    const atLimit =
      countsMessage &&
      session.userMessageCount >= SESSION_LIMITS.userMessagesPerSession;

    if (!atLimit) throw turnRunningError();

    this.logger.warn('Session message limit reached', {
      userId,
      sessionId: session.id,
    });

    throw sessionError(
      HttpStatus.TOO_MANY_REQUESTS,
      'session-message-limit',
      'This chat has reached its message limit',
    );
  }

  // The uiId of the last message, which must be the user's.
  private async unansweredMessageId(
    sessionId: Types.ObjectId,
  ): Promise<string> {
    const last = await this.messageModel
      .findOne({ session: sessionId })
      .sort({ createdAt: -1, _id: -1 });

    if (last?.role !== 'user') {
      throw sessionError(
        HttpStatus.BAD_REQUEST,
        'nothing-to-answer',
        'Send a message to run a turn',
      );
    }

    return last.uiId;
  }

  private async insertUserMessage(
    sessionId: Types.ObjectId,
    { id, text }: TurnMessageDto,
    transaction?: ClientSession,
  ): Promise<void> {
    const message = new Message();
    message.session = sessionId;
    message.uiId = id;
    message.role = 'user';
    message.parts = [{ type: 'text', text }];
    message.usage = null;

    await new this.messageModel(message).save({ session: transaction });
  }

  private async toDetail(
    session: AgentSessionDocument,
  ): Promise<SessionDetail> {
    const detail = toSessionDetail(
      session,
      await this.subjectsOf([session]),
      await this.history(session._id),
    );

    if (!detail) throw new NotFoundException('Session not found');

    return detail;
  }

  private subjectsOf(sessions: AgentSessionDocument[]): Promise<ChatSubjects> {
    return this.readingService.chatSubjects(
      sessions.map((session) => session.book),
      sessions.flatMap((session) => (session.chapter ? [session.chapter] : [])),
    );
  }

  // Each session's latest message, keyed by session id.
  private async lastMessages(
    sessionIds: Types.ObjectId[],
  ): Promise<Map<string, SessionSummary['lastMessage']>> {
    const latest = await this.messageModel.aggregate<{
      _id: Types.ObjectId;
      role: MessageRole;
      parts: UIMessage['parts'];
    }>([
      { $match: { session: { $in: sessionIds } } },
      { $sort: { session: 1, createdAt: -1, _id: -1 } },
      {
        $group: {
          _id: '$session',
          role: { $first: '$role' },
          parts: { $first: '$parts' },
        },
      },
    ]);

    return new Map(
      latest.map(({ _id, role, parts }) => [
        _id.toString(),
        lastMessageOf({ role, parts }),
      ]),
    );
  }

  private ownedBy(userId: string): { user: Types.ObjectId } {
    return { user: new Types.ObjectId(userId) };
  }

  async findOwned(
    userId: string,
    sessionId: string,
  ): Promise<AgentSessionDocument> {
    const id = parseObjectId(sessionId);

    const session =
      id &&
      (await this.sessionModel.findOne({
        _id: id,
        ...this.ownedBy(userId),
      }));

    if (!session) throw new NotFoundException('Session not found');

    return session;
  }

  // Oldest first, as stored.
  async history(sessionId: Types.ObjectId): Promise<UIMessage[]> {
    const messages = await this.messageModel
      .find({ session: sessionId })
      .sort({ createdAt: 1, _id: 1 })
      .lean();

    return messages.map(({ uiId, role, parts }) => ({
      id: uiId,
      role,
      parts,
    }));
  }
}
