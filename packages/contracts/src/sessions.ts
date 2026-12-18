// `working` while a turn runs.
export const SESSION_STATUSES = ["working", "ready"] as const;
export type SessionStatus = (typeof SESSION_STATUSES)[number];

export const SESSION_LIMITS = {
  sessionsPerMonth: 20,
  userMessagesPerSession: 40,
  turnMessageMaxLength: 30_000,
  messageIdMaxLength: 100,
  sessionsPageSize: 20,
  sessionsPageMaxSize: 50,
} as const;

export const SESSION_ERROR_CODES = [
  "monthly-session-limit",
  "turn-running",
  "session-message-limit",
  "nothing-to-answer",
  // Sent as a turn stream's error: the message was declined and taken back.
  "reply-declined",
  // Sent as a turn stream's error: the session's first message was declined, and is kept.
  "first-message-declined",
] as const;

export type SessionErrorCode = (typeof SESSION_ERROR_CODES)[number];

export type RunTurnRequest = {
  message?: { id: string; text: string };
};

// The book and chapter a chat is about. A whole-book chat (later) has no chapter.
export type SessionBook = {
  id: string;
  title: string;
  author: string;
  coverUrl: string | null;
};

export type SessionChapter = {
  id: string;
  marker: string;
  name: string;
};

export type SessionSummary = {
  id: string;
  status: SessionStatus;
  book: SessionBook;
  chapter: SessionChapter | null;
  // The latest message's text, for the Chats tab.
  lastMessage: { role: "user" | "assistant"; text: string } | null;
  createdAt: string;
  updatedAt: string;
};

// GET /sessions, newest activity first. `cursor` is the last id of the previous page.
export type ListSessionsQuery = {
  bookId?: string;
  cursor?: string;
  limit?: number;
};

export type SessionPage = {
  items: SessionSummary[];
  // Null on the last page.
  nextCursor: string | null;
};

// Messages are AI SDK UI messages; typed loosely so the contracts don't
// depend on the SDK.
export type SessionDetail = {
  id: string;
  status: SessionStatus;
  book: SessionBook;
  chapter: SessionChapter | null;
  userMessageCount: number;
  messageLimit: number;
  messages: SessionMessage[];
};

export type SessionMessage = {
  id: string;
  role: "user" | "assistant";
  parts: object[];
};

export type UsageCount = { used: number; limit: number; resetsAt: string };

export type UsageResponse = {
  sessions: UsageCount;
  chapters: UsageCount;
};

// The 429 body for `monthly-session-limit`.
export type MonthlySessionLimitError = {
  code: "monthly-session-limit";
  message: string;
  used: number;
  limit: number;
  resetsAt: string;
};
