import type { INestApplication } from '@nestjs/common';
import { Types } from 'mongoose';
import request from 'supertest';
import {
  afterAll,
  beforeAll,
  describe,
  expect,
  it,
  onTestFinished,
  vi,
} from 'vitest';
import { createTestApp } from '../../../../test/integration/create-test-app';
import { getTestDatabase } from '../../../../test/integration/database';
import { fakeAnthropicApi } from '../../../../test/integration/fake-anthropic-api';
import {
  chapterText,
  recapOutput,
  seedBook,
  seedFinished,
  seedMonthlyUsage,
  seedOnboarded,
  type SeededBook,
} from '../../../../test/integration/session-fixtures';
import {
  signUp,
  TEST_ORIGIN,
} from '../../../lib/__integration__/sign-up.fixture';
import { RecapReset } from '../recaps/recap-reset';

describe('Chapters and recaps (integration)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  const api = (
    method: 'get' | 'post' | 'patch' | 'delete',
    path: string,
    cookie: string[],
  ) =>
    request(app.getHttpServer())
      [method](`/api${path}`)
      .set('Origin', TEST_ORIGIN)
      .set('Cookie', cookie);

  const reader = async (email = 'ada@example.com') => {
    const user = await signUp(app, { email });
    await seedOnboarded(user.userId);
    const book = await seedBook(user.userId);
    return { ...user, book };
  };

  const chapterPath = ({ bookId, chapterIds }: SeededBook, index: number) =>
    `/books/${bookId}/chapters/${chapterIds[index]}`;

  const finish = (cookie: string[], book: SeededBook, index: number) =>
    api('patch', chapterPath(book, index), cookie).send({ finished: true });

  const recapOf = (cookie: string[], book: SeededBook, index: number) =>
    api('get', `${chapterPath(book, index)}/recap`, cookie);

  const waitForRecap = (
    cookie: string[],
    book: SeededBook,
    index: number,
    status: string,
  ) =>
    vi.waitFor(
      async () => {
        const recap = await recapOf(cookie, book, index);
        expect(recap.body.status).toBe(status);
        return recap.body;
      },
      { timeout: 5_000, interval: 20 },
    );

  const sentPrompt = (index: number) =>
    JSON.stringify(fakeAnthropicApi.requests[index].messages);

  describe('PATCH /books/:bookId/chapters/:chapterId', () => {
    it('finishes the next chapter, then writes its recap in the background', async () => {
      const { cookie, book } = await reader();
      fakeAnthropicApi.reply({ kind: 'object', value: recapOutput() });

      const finished = await finish(cookie, book, 0).expect(200);

      expect(finished.body).toEqual({
        chapter: expect.objectContaining({
          id: book.chapterIds[0],
          finishedAt: expect.any(String),
          recap: { status: 'writing' },
        }),
        recap: { status: 'writing' },
      });

      expect(await waitForRecap(cookie, book, 0, 'ready')).toEqual({
        status: 'ready',
        ...recapOutput(),
      });

      const [sent] = fakeAnthropicApi.requests;
      expect(sent.model).toBe('claude-sonnet-5-5');
      expect(sentPrompt(0)).toContain(chapterText(1));
      expect(sentPrompt(0)).toContain('Messy');

      const shelfBook = await getTestDatabase()
        .collection('books')
        .findOne({ _id: new Types.ObjectId(book.bookId) });

      expect(shelfBook?.lastChapterFinishedAt).toEqual(expect.any(Date));
    });

    it('shows each finished chapter’s recap on the book, with its preview lines', async () => {
      const { cookie, book } = await reader();
      fakeAnthropicApi.reply({ kind: 'object', value: recapOutput() });
      await finish(cookie, book, 0).expect(200);
      await waitForRecap(cookie, book, 0, 'ready');

      const detail = await api('get', `/books/${book.bookId}`, cookie).expect(
        200,
      );

      const [first, second] = detail.body.chapters;

      expect(first.recap).toEqual({
        status: 'ready',
        cast: ['Margaret', 'Celia', 'The Dowager'],
        preview: [recapOutput().messages[1], recapOutput().messages[2]],
      });

      expect(second.recap).toBeNull();
      expect(detail.body.finishedCount).toBe(1);
    });

    it('passes the cast of the book’s earlier ready recaps, so names carry on', async () => {
      const { cookie, userId, book } = await reader();
      await seedFinished(userId, book, 1, { cast: ['Margaret', 'Lord Ashby'] });
      fakeAnthropicApi.reply({ kind: 'object', value: recapOutput(2) });

      await finish(cookie, book, 1).expect(200);
      await waitForRecap(cookie, book, 1, 'ready');

      expect(sentPrompt(0)).toContain(
        JSON.stringify(['Margaret', 'Lord Ashby']).replace(/"/g, '\\"'),
      );
    });

    it('refuses any chapter but the next unfinished one with a 409', async () => {
      const { cookie, book } = await reader();
      fakeAnthropicApi.reply({ kind: 'object', value: recapOutput() });

      const skipped = await finish(cookie, book, 1).expect(409);
      expect(skipped.body.code).toBe('chapter-not-next');

      await finish(cookie, book, 0).expect(200);
      const again = await finish(cookie, book, 0).expect(409);
      expect(again.body.code).toBe('chapter-not-next');

      await waitForRecap(cookie, book, 0, 'ready');
      expect(fakeAnthropicApi.requests).toHaveLength(1);
    });

    it('finishes the next chapter while the previous recap is still being written', async () => {
      const { cookie, book } = await reader();

      // No reply queued: the first recap stays writing.
      await finish(cookie, book, 0).expect(200);
      await finish(cookie, book, 1).expect(200);
    });

    describe('monthly cap', () => {
      // Seconds into a new UTC month, so the boundary is what's tested.
      const intoNovember = () => {
        vi.useFakeTimers({
          toFake: ['Date'],
          now: new Date('2026-11-01T00:00:05Z'),
        });

        onTestFinished(() => {
          vi.useRealTimers();
        });
      };

      const resetsAt = '2026-12-01T00:00:00.000Z';

      it('allows 40 finishes a calendar month, and removing a book gives none back', async () => {
        const { cookie, userId, book } = await reader();
        intoNovember();

        // Last month's full count doesn't carry over.
        await seedMonthlyUsage(userId, new Date('2026-10-01T00:00:00Z'), {
          chaptersFinished: 40,
        });

        await seedMonthlyUsage(userId, new Date('2026-11-01T00:00:00Z'), {
          chaptersFinished: 39,
        });

        // No reply queued: the recap stays writing.
        await finish(cookie, book, 0).expect(200);

        const fortyFirst = await finish(cookie, book, 1).expect(429);

        expect(fortyFirst.body).toMatchObject({
          code: 'monthly-chapter-limit',
          used: 40,
          limit: 40,
          resetsAt,
        });

        const detail = await api('get', `/books/${book.bookId}`, cookie);
        expect(detail.body.finishedCount).toBe(1);

        await api('delete', `/books/${book.bookId}`, cookie).expect(204);

        const again = await seedBook(userId);
        await finish(cookie, again, 0).expect(429);

        const usage = await api('get', '/usage', cookie);
        expect(usage.body.chapters).toEqual({ used: 40, limit: 40, resetsAt });
      });

      it('lets only one of two finishes at once take the last one', async () => {
        const { cookie, userId, book } = await reader();
        const other = await seedBook(userId, { title: 'The Deluge' });
        intoNovember();

        await seedMonthlyUsage(userId, new Date('2026-11-01T00:00:00Z'), {
          chaptersFinished: 39,
        });

        const statuses = await Promise.all([
          finish(cookie, book, 0).then((res) => res.status),
          finish(cookie, other, 0).then((res) => res.status),
        ]);

        expect(statuses.sort()).toEqual([200, 429]);

        const usage = await api('get', '/usage', cookie);
        expect(usage.body.chapters.used).toBe(40);
      });
    });

    it('refuses any other body with 400', async () => {
      const { cookie, book } = await reader();

      await api('patch', chapterPath(book, 0), cookie)
        .send({ finished: false })
        .expect(400);

      await api('patch', chapterPath(book, 0), cookie)
        .send({ finished: true, extra: 1 })
        .expect(400);
    });

    it("answers 404 for another reader's chapter and an unknown one", async () => {
      const owner = await reader();
      const other = await reader('grace@example.com');

      await finish(other.cookie, owner.book, 0).expect(404);

      await api(
        'patch',
        `/books/${owner.book.bookId}/chapters/not-an-id`,
        owner.cookie,
      )
        .send({ finished: true })
        .expect(404);

      await finish(
        owner.cookie,
        { ...owner.book, bookId: other.book.bookId },
        0,
      ).expect(404);
    });
  });

  describe('recap writing', () => {
    it('tries once more after an answer that breaks the cast rule', async () => {
      const { cookie, book } = await reader();
      const stranger = { ...recapOutput(), cast: ['Margaret'] };

      fakeAnthropicApi.reply(
        { kind: 'object', value: stranger },
        { kind: 'object', value: recapOutput() },
      );

      await finish(cookie, book, 0).expect(200);

      await waitForRecap(cookie, book, 0, 'ready');
      expect(fakeAnthropicApi.requests).toHaveLength(2);
    });

    it('fails after two broken answers, then Try again writes it', async () => {
      const { cookie, book } = await reader();
      const previewOnAction = { ...recapOutput(), preview: [1, 3] };

      fakeAnthropicApi.reply(
        { kind: 'object', value: previewOnAction },
        { kind: 'error', status: 500 },
      );

      await finish(cookie, book, 0).expect(200);

      expect(await waitForRecap(cookie, book, 0, 'failed')).toEqual({
        status: 'failed',
      });

      fakeAnthropicApi.reply({ kind: 'object', value: recapOutput() });

      const retried = await api(
        'post',
        `${chapterPath(book, 0)}/recap`,
        cookie,
      ).expect(200);

      expect(retried.body).toEqual({ status: 'writing' });
      await waitForRecap(cookie, book, 0, 'ready');
      expect(fakeAnthropicApi.requests).toHaveLength(3);
    });

    it('refuses Try again unless the recap failed', async () => {
      const { cookie, userId, book } = await reader();
      await seedFinished(userId, book, 1);

      const refused = await api(
        'post',
        `${chapterPath(book, 0)}/recap`,
        cookie,
      ).expect(409);

      expect(refused.body.code).toBe('recap-not-failed');
      expect(fakeAnthropicApi.requests).toHaveLength(0);
    });

    it('answers 404 for the recap of an unfinished chapter', async () => {
      const { cookie, book } = await reader();

      await recapOf(cookie, book, 0).expect(404);
      await api('post', `${chapterPath(book, 0)}/recap`, cookie).expect(404);
    });

    it('marks recaps still being written failed when the server starts', async () => {
      const { cookie, book } = await reader();
      await finish(cookie, book, 0).expect(200);

      await app.get(RecapReset).onApplicationBootstrap();

      expect((await recapOf(cookie, book, 0)).body).toEqual({
        status: 'failed',
      });
    });
  });

  describe('DELETE /books/:bookId', () => {
    it("removes the book's recaps, chats and their messages, and no one else's", async () => {
      const { cookie, userId, book } = await reader();
      const kept = await seedBook(userId, { title: 'Kept' });

      await seedFinished(userId, book, 1);
      await seedFinished(userId, kept, 1);

      const chats = await Promise.all(
        [book, kept].map(async (each) => {
          const created = await api(
            'post',
            `${chapterPath(each, 0)}/session`,
            cookie,
          ).expect(201);

          fakeAnthropicApi.reply({
            kind: 'stream',
            blocks: [{ type: 'text', text: 'Hello.' }],
          });

          await api('post', `/sessions/${created.body.id}/turns`, cookie)
            .send({
              message: {
                id: `opener-${each.bookId}`,
                text: "Let's talk about chapter 1",
              },
            })
            .expect(200);

          return created.body.id as string;
        }),
      );

      await api('delete', `/books/${book.bookId}`, cookie).expect(204);

      const db = getTestDatabase();
      const ofBook = (id: string) => ({ book: new Types.ObjectId(id) });

      expect(
        await db.collection('recaps').countDocuments(ofBook(book.bookId)),
      ).toBe(0);

      expect(
        await db
          .collection('agent-sessions')
          .countDocuments(ofBook(book.bookId)),
      ).toBe(0);

      expect(
        await db
          .collection('messages')
          .countDocuments({ session: new Types.ObjectId(chats[0]) }),
      ).toBe(0);

      expect(
        await db.collection('recaps').countDocuments(ofBook(kept.bookId)),
      ).toBe(1);

      expect(
        await db
          .collection('messages')
          .countDocuments({ session: new Types.ObjectId(chats[1]) }),
      ).toBe(2);

      await api('get', `/sessions/${chats[0]}`, cookie).expect(404);
      await recapOf(cookie, book, 0).expect(404);
    });
  });
});
