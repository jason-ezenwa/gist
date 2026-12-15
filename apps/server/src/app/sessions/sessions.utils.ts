import { UTCDate } from '@date-fns/utc';
import {
  SESSION_LIMITS,
  type SessionDetail,
  type SessionStatus,
  type SessionSummary,
} from '@gist/contracts';
import type { UIMessage } from 'ai';
import { addMonths, startOfMonth } from 'date-fns';
import type { AgentSessionDocument } from './session.schema';
import type { ChatSubjects, MonthlyPeriod } from './sessions.types';

// The UTC calendar month `now` falls in.
export function monthlyPeriod(now: Date): MonthlyPeriod {
  const start = startOfMonth(new UTCDate(now));

  return { start: new Date(start), resetsAt: new Date(addMonths(start, 1)) };
}

// Claude's compaction summary goes back to the API but never to the screen.
export function isCompactionPart(part: UIMessage['parts'][number]): boolean {
  return (
    part.type === 'text' &&
    part.providerMetadata?.anthropic?.type === 'compaction'
  );
}

// A message's text on one line, as the Chats tab shows it; null when it has none.
export function lastMessageOf({
  role,
  parts,
}: Pick<UIMessage, 'role' | 'parts'>): SessionSummary['lastMessage'] {
  const text = parts
    .flatMap((part) =>
      part.type === 'text' && !isCompactionPart(part) ? [part.text] : [],
    )
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!text) return null;

  return { role: role === 'assistant' ? 'assistant' : 'user', text };
}

function statusOf(session: AgentSessionDocument): SessionStatus {
  return session.turnStartedAt ? 'working' : 'ready';
}

// Null when the session's book is gone.
function subjectsOf(
  session: AgentSessionDocument,
  { books, chapters }: ChatSubjects,
): Pick<SessionSummary, 'book' | 'chapter'> | null {
  const book = books.get(session.book.toString());
  if (!book) return null;

  return {
    book,
    chapter:
      (session.chapter && chapters.get(session.chapter.toString())) ?? null,
  };
}

export function toSessionSummary(
  session: AgentSessionDocument,
  subjects: ChatSubjects,
  lastMessage: SessionSummary['lastMessage'],
): SessionSummary | null {
  const about = subjectsOf(session, subjects);
  if (!about) return null;

  return {
    id: session.id,
    status: statusOf(session),
    ...about,
    lastMessage,
    createdAt: session.createdAt.toISOString(),
    updatedAt: session.updatedAt.toISOString(),
  };
}

export function toSessionDetail(
  session: AgentSessionDocument,
  subjects: ChatSubjects,
  messages: UIMessage[],
): SessionDetail | null {
  const about = subjectsOf(session, subjects);
  if (!about) return null;

  return {
    id: session.id,
    status: statusOf(session),
    ...about,
    userMessageCount: session.userMessageCount,
    messageLimit: SESSION_LIMITS.userMessagesPerSession,
    messages: messages.map(({ id, role, parts }) => ({
      id,
      role: role === 'assistant' ? 'assistant' : 'user',
      parts: parts.filter((part) => !isCompactionPart(part)),
    })),
  };
}
