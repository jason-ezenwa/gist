import type { SessionBook, SessionChapter } from '@gist/contracts';
import type { SessionContext } from '../common/common.types';
import type { MESSAGE_ROLES } from './sessions.constants';

export type MonthlyPeriod = {
  start: Date;
  resetsAt: Date;
};

// The book and chapter a chat is about, from the session, never the model.
export type ChatContext = SessionContext & {
  bookId: string;
  chapterId: string | null;
};

// A turn holding the session's lock, identified by its own stamp.
// `messageId`: the user message it answers.
export type ClaimedTurn = ChatContext & {
  startedAt: Date;
  messageId: string;
};

// The turn lock, held by a turn or by other work on the session.
export type ClaimedLock = Pick<ClaimedTurn, 'sessionId' | 'startedAt'>;

export type MessageRole = (typeof MESSAGE_ROLES)[number];

// What the Chats tab shows about each chat's book and chapter.
export type ChatSubjects = {
  books: Map<string, SessionBook>;
  chapters: Map<string, SessionChapter>;
};
