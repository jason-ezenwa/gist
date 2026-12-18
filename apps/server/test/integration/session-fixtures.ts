import type { CreateProfileRequest } from '@gist/contracts';
import { Types } from 'mongoose';
import { getTestDatabase } from './database';

const readingPreferences: CreateProfileRequest = {
  genres: ['mysteries', 'big-ideas'],
  recapStyle: 'messy',
};

// What onboarding leaves behind, written straight to the database.
export async function seedOnboarded(userId: string): Promise<void> {
  const now = new Date();

  await getTestDatabase()
    .collection('profiles')
    .insertOne({
      user: new Types.ObjectId(userId),
      ...readingPreferences,
      createdAt: now,
      updatedAt: now,
    });
}

export type SeededBook = { bookId: string; chapterIds: string[] };

// A book on the reader's shelf, written straight to the database, with
// `chapters` chapters named "chapter 1"… and nothing finished.
export async function seedBook(
  userId: string,
  { chapters = 3, title = 'The Duchess Affair' } = {},
): Promise<SeededBook> {
  const db = getTestDatabase();
  const user = new Types.ObjectId(userId);
  const now = new Date();

  const { insertedId: book } = await db.collection('books').insertOne({
    user,
    status: 'on-shelf',
    title,
    author: 'Ada Writer',
    kind: 'fiction',
    genres: ['romance'],
    mood: 'bright',
    format: 'epub',
    fileKey: {
      key: `${new Types.ObjectId().toHexString()}.epub`,
      mimeType: 'application/epub+zip',
    },
    fileHash: new Types.ObjectId().toHexString(),
    chapterCount: chapters,
    addedToShelfAt: now,
    createdAt: now,
    updatedAt: now,
  });

  const { insertedIds } = await db.collection('chapters').insertMany(
    Array.from({ length: chapters }, (_, index) => ({
      book,
      user,
      position: index + 1,
      marker: String(index + 1),
      name: `chapter ${index + 1}`,
      heading: `Chapter ${index + 1}`,
      text: chapterText(index + 1),
      wordCount: 12,
      createdAt: now,
      updatedAt: now,
    })),
  );

  return {
    bookId: book.toHexString(),
    chapterIds: Object.values(insertedIds).map((id) => id.toHexString()),
  };
}

export const chapterText = (position: number) =>
  `The text of chapter ${position}: Margaret danced with the wrong brother.`;

// Finished, with a ready recap, as a finish and its recap call leave it.
export async function seedFinished(
  userId: string,
  { bookId, chapterIds }: SeededBook,
  count: number,
  recap: object = {},
): Promise<void> {
  const db = getTestDatabase();
  const finishedAt = new Date();

  for (const [index, chapterId] of chapterIds.slice(0, count).entries()) {
    const chapter = new Types.ObjectId(chapterId);

    await db
      .collection('chapters')
      .updateOne({ _id: chapter }, { $set: { finishedAt } });

    await db.collection('recaps').insertOne({
      user: new Types.ObjectId(userId),
      book: new Types.ObjectId(bookId),
      chapter,
      position: index + 1,
      status: 'ready',
      ...recapOutput(index + 1),
      ...recap,
      createdAt: finishedAt,
      updatedAt: finishedAt,
    });
  }
}

// A recap that passes every check, its lines tagged with its chapter.
export const recapOutput = (position = 1) => ({
  cast: ['Margaret', 'Celia', 'The Dowager'],
  messages: [
    { kind: 'text', from: 'Margaret', text: `it was ONE dance (${position})` },
    {
      kind: 'text',
      from: 'Celia',
      text: 'with the wrong brother. in front of everyone.',
    },
    {
      kind: 'text',
      from: 'The Dowager',
      text: 'I have never been so delighted',
    },
    { kind: 'deleted', from: 'Margaret', count: 2 },
    { kind: 'text', from: 'Margaret', text: 'grandmother did you PLAN this' },
    { kind: 'left', from: 'The Dowager' },
  ],
  preview: [1, 2],
});

// A reader's counts for the UTC month starting at `month`, as finishes and new chats leave them.
export async function seedMonthlyUsage(
  userId: string,
  month: Date,
  counts: { chaptersFinished?: number; sessionsCreated?: number },
): Promise<void> {
  await getTestDatabase()
    .collection('monthly-usage')
    .insertOne({
      user: new Types.ObjectId(userId),
      month,
      chaptersFinished: 0,
      sessionsCreated: 0,
      ...counts,
      createdAt: month,
      updatedAt: month,
    });
}

export async function seedSessions(
  userId: string,
  bookId: string,
  dates: Date[],
): Promise<void> {
  await getTestDatabase()
    .collection('agent-sessions')
    .insertMany(
      dates.map((date) => ({
        user: new Types.ObjectId(userId),
        book: new Types.ObjectId(bookId),
        userMessageCount: 0,
        turnStartedAt: null,
        createdAt: date,
        updatedAt: date,
      })),
    );
}

export function findSession(sessionId: string) {
  return getTestDatabase()
    .collection('agent-sessions')
    .findOne({ _id: new Types.ObjectId(sessionId) });
}

export function findMessages(sessionId: string) {
  return getTestDatabase()
    .collection('messages')
    .find({ session: new Types.ObjectId(sessionId) })
    .sort({ createdAt: 1, _id: 1 })
    .toArray();
}

export function setSession(sessionId: string, fields: Record<string, unknown>) {
  return getTestDatabase()
    .collection('agent-sessions')
    .updateOne({ _id: new Types.ObjectId(sessionId) }, { $set: fields });
}

export function deferred(): { promise: Promise<void>; resolve: () => void } {
  let resolve!: () => void;

  const promise = new Promise<void>((done) => {
    resolve = done;
  });

  return { promise, resolve };
}
