import type { INestApplication } from '@nestjs/common';
import type { BookAnalysis } from '@gist/contracts';
import { Types } from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp } from '../../../../test/integration/create-test-app';
import { getTestDatabase } from '../../../../test/integration/database';
import { fakeAnthropicApi } from '../../../../test/integration/fake-anthropic-api';
import { fakeOpenLibrary } from '../../../../test/integration/fake-open-library';
import { fakeR2 } from '../../../../test/integration/fake-r2';
import { seedOnboarded } from '../../../../test/integration/session-fixtures';
import { signUp, TEST_ORIGIN } from '../../../lib/__integration__/sign-up.fixture';
import { buildEpub, buildPdf, pdfLineY, prose, type EpubSection } from './book-fixtures';

const DAY_MS = 24 * 60 * 60 * 1000;
const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]);

const sections: EpubSection[] = [
  { title: 'Copyright', type: 'copyright-page', paragraphs: ['All rights reserved.'] },
  { title: 'Prologue', paragraphs: prose('Prologue') },
  { title: 'Chapter One', paragraphs: prose('One', 30), file: 'part-one.xhtml' },
  { title: 'Chapter Two', paragraphs: prose('Two'), file: 'part-one.xhtml' },
  { title: 'Acknowledgments', type: 'acknowledgments', paragraphs: ['Thanks to all.'] },
];

const details: Omit<BookAnalysis, 'pieces'> = {
  title: 'The Harbour',
  author: 'Ada Writer',
  kind: 'fiction',
  genres: ['literary'],
  mood: 'quiet, salt-worn',
};

const labelled: BookAnalysis = {
  ...details,
  pieces: [
    { index: 0, label: 'front-matter' },
    { index: 1, label: 'chapter', marker: 'Pro', name: 'the prologue' },
    { index: 2, label: 'chapter', marker: '1', name: 'chapter 1' },
    { index: 3, label: 'chapter', marker: '2', name: 'chapter 2' },
    { index: 4, label: 'back-matter' },
  ],
};

const epub = (options: Partial<Parameters<typeof buildEpub>[0]> = {}) =>
  buildEpub({
    title: 'the harbour (file)',
    author: 'A. Writer',
    cover: { data: JPEG, mimeType: 'image/jpeg' },
    sections,
    ...options,
  });

// Front matter, then three chapters; chapter 2 starts halfway down page 3.
const pdfPages = [
  ['Contents', 'Chapter 1 ... 2'],
  ['CHAPTER 1', 'It was a cold morning on the harbour.'],
  ['The boats stayed in.', 'CHAPTER 2', 'Second chapter opens here.'],
  ['CHAPTER 3', 'The last chapter of all.'],
];

const pdfLabels = (count: number): BookAnalysis => ({
  ...details,
  pieces: Array.from({ length: count }, (_, index) =>
    index === 0
      ? { index, label: 'front-matter' as const }
      : { index, label: 'chapter' as const, marker: String(index), name: `chapter ${index}` },
  ),
});

describe('Books (integration)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  const http = () => request(app.getHttpServer());

  const withSession = (req: request.Test, cookie?: string[]) => {
    req.set('Origin', TEST_ORIGIN);
    if (cookie) req.set('Cookie', cookie);
    return req;
  };

  const reader = async (email = 'ada@example.com') => {
    const user = await signUp(app, { email });
    await seedOnboarded(user.userId);
    return user;
  };

  const upload = (
    cookie: string[] | undefined,
    file: Buffer,
    filename = 'book.epub',
    contentType = 'application/epub+zip',
  ) =>
    withSession(http().post('/api/books'), cookie).attach('file', file, {
      filename,
      contentType,
    });

  const uploadPdf = (cookie: string[], file: Buffer) =>
    upload(cookie, file, 'book.pdf', 'application/pdf');

  const addToShelf = (cookie: string[], bookId: string, body: object = { status: 'on-shelf' }) =>
    withSession(http().patch(`/api/books/${bookId}`), cookie).send(body);

  const getShelf = (cookie: string[]) => withSession(http().get('/api/books'), cookie);

  const getBook = (cookie: string[], bookId: string) =>
    withSession(http().get(`/api/books/${bookId}`), cookie);

  const removeBook = (cookie: string[], bookId: string) =>
    withSession(http().delete(`/api/books/${bookId}`), cookie);

  const db = () => getTestDatabase();

  const findBook = (bookId: string) =>
    db().collection('books').findOne({ _id: new Types.ObjectId(bookId) });

  const findChapters = (bookId: string) =>
    db()
      .collection('chapters')
      .find({ book: new Types.ObjectId(bookId) })
      .sort({ position: 1 })
      .toArray();

  const storedPaths = () => [...fakeR2.objects.keys()];

  // A book on the shelf, from an EPUB whose sections are the default ones.
  const shelve = async (cookie: string[], file: Buffer = epub()) => {
    fakeAnthropicApi.reply({ kind: 'object', value: labelled });
    const draft = await upload(cookie, file).expect(201);
    await addToShelf(cookie, draft.body.book.id).expect(200);
    return draft.body.book.id as string;
  };

  const sentText = (index: number) =>
    JSON.stringify(fakeAnthropicApi.requests[index].messages);

  describe('POST /api/books', () => {
    it('reads an EPUB into a draft with its labelled chapters and own cover', async () => {
      const { cookie, userId } = await reader();
      fakeAnthropicApi.reply({ kind: 'object', value: labelled });

      const response = await upload(cookie, epub()).expect(201);

      expect(response.body).toEqual({
        result: 'draft',
        book: {
          id: expect.any(String),
          title: 'The Harbour',
          author: 'Ada Writer',
          chapterCount: 3,
          coverUrl: expect.stringContaining(`pending/${userId}/book-cover/`),
          chapters: [
            { marker: 'Pro', name: 'the prologue' },
            { marker: '1', name: 'chapter 1' },
            { marker: '2', name: 'chapter 2' },
          ],
        },
      });

      const book = await findBook(response.body.book.id);
      const chapters = await findChapters(response.body.book.id);

      expect(book).toMatchObject({ status: 'draft', format: 'epub', ...details });
      expect(book!.expiresAt.getTime()).toBeGreaterThan(Date.now() + DAY_MS - 60_000);
      expect(book!.expiresAt.getTime()).toBeLessThanOrEqual(Date.now() + DAY_MS);

      expect(chapters.map((chapter) => [chapter.position, chapter.heading])).toEqual([
        [1, 'Prologue'],
        [2, 'Chapter One'],
        [3, 'Chapter Two'],
      ]);

      expect(chapters[1].text).toContain('One sentence 30');
      expect(chapters[1].text).not.toContain('Two sentence');

      expect(chapters.every((c) => c.expiresAt.getTime() === book!.expiresAt.getTime())).toBe(
        true,
      );

      expect(storedPaths()).toEqual(
        expect.arrayContaining([
          expect.stringMatching(new RegExp(`^pending/${userId}/book/.+\\.epub$`)),
          expect.stringMatching(new RegExp(`^pending/${userId}/book-cover/.+\\.jpg$`)),
        ]),
      );

      expect(fakeOpenLibrary.searches).toHaveLength(0);
    });

    it('sends the AI each piece opening and the file hints, never the whole text', async () => {
      const { cookie } = await reader();
      fakeAnthropicApi.reply({ kind: 'object', value: labelled });

      await upload(cookie, epub()).expect(201);

      expect(fakeAnthropicApi.requests).toHaveLength(1);
      const sent = sentText(0);
      expect(sent).toContain('\\"fileTitle\\":\\"the harbour (file)\\"');
      expect(sent).toContain('\\"fileAuthor\\":\\"A. Writer\\"');
      expect(sent).toContain('copyright-page');
      expect(sent).toContain('One sentence 1 walks');
      expect(sent).not.toContain('One sentence 30');
      expect(sent).not.toContain('window.evil');
    });

    it('reads an EPUB 2 book from its NCX', async () => {
      const { cookie } = await reader();
      fakeAnthropicApi.reply({ kind: 'object', value: labelled });

      const response = await upload(cookie, epub({ version: 2 })).expect(201);

      expect(response.body.book.chapterCount).toBe(3);
      expect(response.body.book.coverUrl).not.toBeNull();
    });

    it('cuts a PDF at its bookmarks, splitting a shared page at the bookmark position', async () => {
      const { cookie } = await reader();
      fakeAnthropicApi.reply({ kind: 'object', value: pdfLabels(4) });

      const pdf = await buildPdf({
        pages: pdfPages,
        bookmarks: [
          { title: 'Contents', page: 1 },
          {
            title: 'Part One',
            page: 2,
            children: [
              { title: 'Chapter 1', page: 2 },
              { title: 'Chapter 2', page: 3, y: pdfLineY(1) + 10 },
            ],
          },
          { title: 'Chapter 3', page: 4 },
        ],
      });

      const response = await uploadPdf(cookie, pdf).expect(201);

      // Part One shares page 2 with chapter 1 and gets no text of its own.
      expect(fakeAnthropicApi.requests).toHaveLength(1);
      const chapters = await findChapters(response.body.book.id);

      expect(chapters.map((chapter) => chapter.text)).toEqual([
        'CHAPTER 1\nIt was a cold morning on the harbour.\n\nThe boats stayed in.',
        'CHAPTER 2\nSecond chapter opens here.',
        'CHAPTER 3\nThe last chapter of all.',
      ]);

      expect(chapters[0].part).toBe('Part One');
      expect((await findBook(response.body.book.id))!.format).toBe('pdf');
    });

    it('asks the AI where sections start in a PDF without bookmarks, then labels them', async () => {
      const { cookie } = await reader();

      fakeAnthropicApi.reply(
        {
          kind: 'object',
          value: {
            entries: [
              { heading: 'Contents', page: 1 },
              { heading: 'Chapter 1', page: 2 },
              { heading: 'Chapter 3', page: 4 },
            ],
          },
        },
        { kind: 'object', value: pdfLabels(3) },
      );

      const response = await uploadPdf(cookie, await buildPdf({ pages: pdfPages })).expect(201);

      expect(fakeAnthropicApi.requests).toHaveLength(2);
      expect(sentText(0)).toContain('[p3] The boats stayed in.  CHAPTER 2');
      const chapters = await findChapters(response.body.book.id);
      expect(chapters.map((chapter) => chapter.heading)).toEqual(['Chapter 1', 'Chapter 3']);
      expect(chapters[0].text).toContain('Second chapter opens here.');
    });

    it('asks again when the found pages are not in order', async () => {
      const { cookie } = await reader();

      fakeAnthropicApi.reply(
        { kind: 'object', value: { entries: [{ heading: 'A', page: 4 }, { heading: 'B', page: 2 }] } },
        {
          kind: 'object',
          value: { entries: [{ heading: 'Contents', page: 1 }, { heading: 'A', page: 2 }] },
        },
        { kind: 'object', value: pdfLabels(2) },
      );

      await uploadPdf(cookie, await buildPdf({ pages: pdfPages })).expect(201);

      expect(fakeAnthropicApi.requests).toHaveLength(3);
    });

    it('reads a PDF with a bookmark on every page as if it had none', async () => {
      const { cookie } = await reader();
      const pages = Array.from({ length: 401 }, (_, i) => [`Page ${i + 1} words.`]);

      fakeAnthropicApi.reply(
        { kind: 'object', value: { entries: [{ heading: 'Contents', page: 1 }, { heading: 'One', page: 2 }] } },
        { kind: 'object', value: pdfLabels(2) },
      );

      const pdf = await buildPdf({
        pages,
        bookmarks: pages.map((_, i) => ({ title: `Page ${i + 1}`, page: i + 1 })),
      });

      await uploadPdf(cookie, pdf).expect(201);

      expect(fakeAnthropicApi.requests).toHaveLength(2);
    });

    it('finds an Open Library cover for a PDF by the title and author', async () => {
      const { cookie, userId } = await reader();
      fakeOpenLibrary.hasCover(JPEG);
      fakeAnthropicApi.reply({ kind: 'object', value: pdfLabels(4) });

      const pdf = await buildPdf({
        pages: pdfPages,
        bookmarks: [1, 2, 3, 4].map((page) => ({ title: `S${page}`, page })),
      });

      const response = await uploadPdf(cookie, pdf).expect(201);

      expect(response.body.book.coverUrl).toContain(`pending/${userId}/book-cover/`);
      expect(fakeOpenLibrary.searches).toHaveLength(1);

      expect(Object.fromEntries(fakeOpenLibrary.searches[0])).toMatchObject({
        title: 'The Harbour',
        author: 'Ada Writer',
      });
    });

    it('falls back to the generated cover when Open Library fails', async () => {
      const { cookie } = await reader();
      fakeOpenLibrary.fail();
      fakeAnthropicApi.reply({ kind: 'object', value: labelled });

      const response = await upload(cookie, epub({ cover: undefined })).expect(201);

      expect(response.body.book.coverUrl).toBeNull();
    });

    it('says a book is already on the shelf without reading it again', async () => {
      const { cookie } = await reader();
      const bookId = await shelve(cookie);
      fakeAnthropicApi.reset();

      const response = await upload(cookie, epub()).expect(200);

      expect(response.body).toEqual({ result: 'already-on-shelf', bookId });
      expect(fakeAnthropicApi.requests).toHaveLength(0);
    });

    it('reads the same file again for another reader', async () => {
      const first = await reader();
      await shelve(first.cookie);
      const second = await reader('grace@example.com');
      fakeAnthropicApi.reply({ kind: 'object', value: labelled });

      await upload(second.cookie, epub()).expect(201);
    });

    it('refuses a PDF with no text with 422 before any AI call', async () => {
      const { cookie } = await reader();

      const response = await uploadPdf(cookie, await buildPdf({ pages: [[], []] })).expect(422);

      expect(response.body.code).toBe('book-unreadable');
      expect(fakeAnthropicApi.requests).toHaveLength(0);
      expect(await db().collection('books').countDocuments()).toBe(0);
    });

    it('refuses a file that is not really an EPUB with 422', async () => {
      const { cookie } = await reader();

      const response = await upload(cookie, Buffer.from('not a zip')).expect(422);

      expect(response.body.code).toBe('book-unreadable');
    });

    it('refuses a book cut into more pieces than one labelling call can hold with 422', async () => {
      const { cookie } = await reader();

      const many = Array.from({ length: 401 }, (_, index) => ({
        title: `Section ${index}`,
        paragraphs: [`Words of section ${index}.`],
      }));

      const response = await upload(cookie, epub({ sections: many })).expect(422);

      expect(response.body.code).toBe('book-unreadable');
      expect(fakeAnthropicApi.requests).toHaveLength(0);
    });

    it('refuses a book the AI finds no chapters in twice with 422', async () => {
      const { cookie } = await reader();

      const noChapters = {
        ...labelled,
        pieces: labelled.pieces.map(({ index }) => ({ index, label: 'front-matter' })),
      };

      fakeAnthropicApi.reply(
        { kind: 'object', value: noChapters },
        { kind: 'object', value: noChapters },
      );

      const response = await upload(cookie, epub()).expect(422);

      expect(response.body.code).toBe('book-unreadable');
      expect(fakeAnthropicApi.requests).toHaveLength(2);
    });

    it('tries once more after an answer that misses a piece', async () => {
      const { cookie } = await reader();

      fakeAnthropicApi.reply(
        { kind: 'object', value: { ...labelled, pieces: labelled.pieces.slice(1) } },
        { kind: 'object', value: labelled },
      );

      await upload(cookie, epub()).expect(201);

      expect(fakeAnthropicApi.requests).toHaveLength(2);
    });

    it('answers 502 when the AI fails twice', async () => {
      const { cookie } = await reader();
      fakeAnthropicApi.reply({ kind: 'error', status: 500 }, { kind: 'text', text: '{broken' });

      const response = await upload(cookie, epub()).expect(502);

      expect(response.body.code).toBe('book-processing-failed');
      expect(await db().collection('books').countDocuments()).toBe(0);
    });

    it('refuses a missing file, a wrong type and a file over 50 MB', async () => {
      const { cookie } = await reader();

      await withSession(http().post('/api/books'), cookie).expect(400);
      await upload(cookie, Buffer.from('doc'), 'book.docx', 'application/msword').expect(400);

      await upload(cookie, Buffer.alloc(50 * 1024 * 1024 + 1), 'big.pdf', 'application/pdf').expect(
        413,
      );

      expect(fakeAnthropicApi.requests).toHaveLength(0);
    });

    it('needs a session and a profile', async () => {
      await upload(undefined, epub()).expect(401);

      const { cookie } = await signUp(app, { email: 'new@example.com' });
      await upload(cookie, epub()).expect(403);
    });
  });

  describe('PATCH /api/books/:bookId', () => {
    it('adds a draft to the shelf: files leave pending/ and nothing expires', async () => {
      const { cookie, userId } = await reader();
      fakeAnthropicApi.reply({ kind: 'object', value: labelled });
      const draft = await upload(cookie, epub()).expect(201);
      const bookId = draft.body.book.id;

      const response = await addToShelf(cookie, bookId).expect(200);

      expect(response.body).toEqual({
        id: bookId,
        title: 'The Harbour',
        author: 'Ada Writer',
        coverUrl: expect.stringContaining(`users/${userId}/book-cover/`),
        chapterCount: 3,
        finishedCount: 0,
        nextChapter: { marker: 'Pro', name: 'the prologue' },
      });

      const book = await findBook(bookId);
      expect(book).toMatchObject({ status: 'on-shelf', addedToShelfAt: expect.any(Date) });
      expect(book).not.toHaveProperty('expiresAt');
      expect((await findChapters(bookId)).some((chapter) => 'expiresAt' in chapter)).toBe(false);

      expect(storedPaths()).toEqual(
        expect.arrayContaining([
          `users/${userId}/book/${book!.fileKey.key}`,
          `users/${userId}/book-cover/${book!.coverKey.key}`,
        ]),
      );

      await addToShelf(cookie, bookId).expect(200);
    });

    it('refuses any other body with 400', async () => {
      const { cookie } = await reader();
      fakeAnthropicApi.reply({ kind: 'object', value: labelled });
      const draft = await upload(cookie, epub()).expect(201);

      await addToShelf(cookie, draft.body.book.id, { status: 'draft' }).expect(400);
      await addToShelf(cookie, draft.body.book.id, { status: 'on-shelf', title: 'X' }).expect(400);
    });

    it("answers 404 for another reader's draft and an expired one", async () => {
      const owner = await reader();
      fakeAnthropicApi.reply({ kind: 'object', value: labelled });
      const draft = await upload(owner.cookie, epub()).expect(201);
      const other = await reader('grace@example.com');

      await addToShelf(other.cookie, draft.body.book.id).expect(404);

      await db()
        .collection('books')
        .updateOne(
          { _id: new Types.ObjectId(draft.body.book.id) },
          { $set: { expiresAt: new Date(Date.now() - 1000) } },
        );

      await addToShelf(owner.cookie, draft.body.book.id).expect(404);
      await addToShelf(owner.cookie, 'not-an-id').expect(404);
    });

    it('answers 409 with the book when the same file reached the shelf meanwhile', async () => {
      const { cookie } = await reader();

      fakeAnthropicApi.reply(
        { kind: 'object', value: labelled },
        { kind: 'object', value: labelled },
      );

      const first = await upload(cookie, epub()).expect(201);
      const second = await upload(cookie, epub()).expect(201);
      await addToShelf(cookie, first.body.book.id).expect(200);

      const response = await addToShelf(cookie, second.body.book.id).expect(409);

      expect(response.body).toMatchObject({
        code: 'already-on-shelf',
        bookId: first.body.book.id,
      });
    });
  });

  describe('GET /api/books', () => {
    it('lists on-shelf books only: the latest chapter finished first, then the latest added', async () => {
      const { cookie } = await reader();
      const reading = await shelve(cookie, epub({ title: 'reading' }));
      const older = await shelve(cookie, epub({ title: 'older' }));
      const newer = await shelve(cookie, epub({ title: 'newer' }));

      await db()
        .collection('books')
        .updateOne(
          { _id: new Types.ObjectId(reading) },
          { $set: { lastChapterFinishedAt: new Date('2026-01-01') } },
        );

      fakeAnthropicApi.reply({ kind: 'object', value: labelled });
      await upload(cookie, epub({ title: 'draft' })).expect(201);

      const response = await getShelf(cookie).expect(200);

      expect(response.body.map((book: { id: string }) => book.id)).toEqual([
        reading,
        newer,
        older,
      ]);
    });

    it("never shows another reader's books", async () => {
      const owner = await reader();
      await shelve(owner.cookie);
      const other = await reader('grace@example.com');

      expect((await getShelf(other.cookie).expect(200)).body).toEqual([]);
    });
  });

  describe('GET /api/books/:bookId', () => {
    it('returns the book with its chapters but never their text', async () => {
      const { cookie } = await reader();
      const bookId = await shelve(cookie);

      const response = await getBook(cookie, bookId).expect(200);

      expect(response.body.chapters).toEqual([
        {
          id: expect.any(String),
          position: 1,
          marker: 'Pro',
          name: 'the prologue',
          heading: 'Prologue',
          part: null,
          finishedAt: null,
          recap: null,
        },
        expect.objectContaining({ position: 2, marker: '1' }),
        expect.objectContaining({ position: 3, marker: '2' }),
      ]);

      expect(JSON.stringify(response.body)).not.toContain('sentence');
    });

    it('answers 404 for a draft', async () => {
      const { cookie } = await reader();
      fakeAnthropicApi.reply({ kind: 'object', value: labelled });
      const draft = await upload(cookie, epub()).expect(201);

      await getBook(cookie, draft.body.book.id).expect(404);
    });
  });

  describe('DELETE /api/books/:bookId', () => {
    it('removes the book, its chapters and its files', async () => {
      const { cookie, userId } = await reader();
      const bookId = await shelve(cookie);

      await removeBook(cookie, bookId).expect(204);

      expect(await findBook(bookId)).toBeNull();
      expect(await findChapters(bookId)).toHaveLength(0);
      expect(storedPaths().filter((path) => path.startsWith(`users/${userId}/`))).toEqual([]);
      await getBook(cookie, bookId).expect(404);
    });

    it("answers 404 for another reader's book", async () => {
      const owner = await reader();
      const bookId = await shelve(owner.cookie);
      const other = await reader('grace@example.com');

      await removeBook(other.cookie, bookId).expect(404);
      expect(await findBook(bookId)).not.toBeNull();
    });
  });

  it('expires drafts and their chapters with TTL indexes', async () => {
    for (const collection of ['books', 'chapters']) {
      const indexes = await db().collection(collection).indexes();

      expect(indexes).toContainEqual(
        expect.objectContaining({ key: { expiresAt: 1 }, expireAfterSeconds: 0 }),
      );
    }
  });
});
