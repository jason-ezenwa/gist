import { INestApplication } from '@nestjs/common';
import { SESSION_LIMITS } from '@gist/contracts';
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
import {
  fakeAnthropicApi,
  type AnthropicReply,
} from '../../../../test/integration/fake-anthropic-api';
import { runTools } from '../../../../test/integration/run-tools';
import {
  chapterText,
  deferred,
  findMessages,
  findSession,
  recapOutput,
  seedBook,
  seedFinished,
  seedOnboarded,
  seedMonthlyUsage,
  seedSessions,
  setSession,
  type SeededBook,
} from '../../../../test/integration/session-fixtures';
import {
  AGENT_MODEL,
  COMPACTION_TRIGGER_TOKENS,
} from '../agent/agent.constants';
import { TurnLockReset } from '../turn-lock-reset';
import {
  signUp,
  TEST_ORIGIN,
} from '../../../lib/__integration__/sign-up.fixture';

const OPENER = {
  message: { id: 'msg-opener', text: "Let's talk about chapter 1" },
};

const getChapter = { position: 1 };

// A first turn that reads the chapter, then says a line about it.
const chapterReplies = (): AnthropicReply[] => [
  {
    kind: 'stream',
    blocks: [
      { type: 'thinking', thinking: 'Reading first.', signature: 'sig-1' },
      {
        type: 'tool_use',
        id: 'toolu_chapter',
        name: 'get_chapter',
        input: getChapter,
      },
    ],
    stopReason: 'tool_use',
    usage: {
      input_tokens: 3000,
      output_tokens: 500,
      cache_read_input_tokens: 1000,
      cache_creation_input_tokens: 2000,
    },
  },
  {
    kind: 'stream',
    blocks: [{ type: 'text', text: 'What a dance.' }],
    usage: {
      input_tokens: 3600,
      output_tokens: 50,
      cache_read_input_tokens: 2500,
    },
  },
];

// The reply's text as the client assembles it, since the stream sends it a word at a time.
const streamedText = (body: string) =>
  body
    .split('\n')
    .filter((line) => line.startsWith('data: {'))
    .map(
      (line) => JSON.parse(line.slice(6)) as { type: string; delta?: string },
    )
    .filter((chunk) => chunk.type === 'text-delta')
    .map((chunk) => chunk.delta)
    .join('');

// The provider adds a custom part per step; stored like every other part.
const withoutCustomParts = (parts: { type: string }[]) =>
  parts.filter(({ type }) => type !== 'custom');

const textReply = (text: string): AnthropicReply => ({
  kind: 'stream',
  blocks: [{ type: 'text', text }],
});

describe('Sessions (integration)', () => {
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

  // A reader with a three-chapter book, the first two finished with ready recaps.
  const onboardedUser = async (email?: string) => {
    const user = await signUp(app, email ? { email } : {});
    await seedOnboarded(user.userId);

    const book = await seedBook(user.userId);
    await seedFinished(user.userId, book, 2);

    return { ...user, book };
  };

  const chatPath = ({ bookId, chapterIds }: SeededBook, index = 0) =>
    `/books/${bookId}/chapters/${chapterIds[index]}/session`;

  const join = (cookie: string[], book: SeededBook, index = 0) =>
    api('post', chatPath(book, index), cookie);

  // A reader and their chapter 1 chat, with no messages yet.
  const startedChat = async (email?: string) => {
    const user = await onboardedUser(email);
    const created = await join(user.cookie, user.book).expect(201);

    return { ...user, id: created.body.id as string };
  };

  const turn = (cookie: string[], id: string, body: object = {}) =>
    api('post', `/sessions/${id}/turns`, cookie).send(body);

  describe('a chapter chat', () => {
    it('is created once the recap is ready, with no messages, and found by its chapter', async () => {
      const { cookie, book } = await onboardedUser();

      const created = await join(cookie, book).expect(201);

      const expected = {
        id: expect.any(String),
        status: 'ready',
        book: {
          id: book.bookId,
          title: 'The Duchess Affair',
          author: 'Ada Writer',
          coverUrl: null,
        },
        chapter: { id: book.chapterIds[0], marker: '1', name: 'chapter 1' },
        userMessageCount: 0,
        messageLimit: SESSION_LIMITS.userMessagesPerSession,
        messages: [],
      };

      expect(created.body).toEqual(expected);

      const found = await api('get', chatPath(book), cookie).expect(200);
      expect(found.body).toEqual(created.body);

      const byId = await api('get', `/sessions/${created.body.id}`, cookie);
      expect(byId.body).toEqual(created.body);
    });

    it('returns the existing chat when joined again, even twice at once', async () => {
      const { cookie, book, userId } = await onboardedUser();

      const [first, second] = await Promise.all([
        join(cookie, book),
        join(cookie, book),
      ]);

      expect([first.status, second.status].sort()).toEqual([200, 201]);
      expect(first.body.id).toBe(second.body.id);

      const again = await join(cookie, book).expect(200);
      expect(again.body.id).toBe(first.body.id);

      expect(
        await getTestDatabase()
          .collection('agent-sessions')
          .countDocuments({ user: new Types.ObjectId(userId) }),
      ).toBe(1);
    });

    it('is refused with a 409 until the recap is ready', async () => {
      const { cookie, book, userId } = await onboardedUser();

      const unfinished = await join(cookie, book, 2).expect(409);
      expect(unfinished.body.code).toBe('recap-not-ready');

      await getTestDatabase()
        .collection('recaps')
        .updateOne(
          { chapter: new Types.ObjectId(book.chapterIds[1]) },
          { $set: { status: 'writing' } },
        );

      const writing = await join(cookie, book, 1).expect(409);
      expect(writing.body.code).toBe('recap-not-ready');

      expect(
        await getTestDatabase()
          .collection('agent-sessions')
          .countDocuments({ user: new Types.ObjectId(userId) }),
      ).toBe(0);
    });

    it('answers 404 before it is created', async () => {
      const { cookie, book } = await onboardedUser();

      await api('get', chatPath(book), cookie).expect(404);
    });

    it("answers 404 for another reader's book or chapter", async () => {
      const owner = await startedChat();
      const other = await onboardedUser('bola@example.com');

      await api('get', chatPath(owner.book), other.cookie).expect(404);
      await join(other.cookie, owner.book).expect(404);

      // Another reader's chapter under one's own book.
      const mixed = { ...other.book, chapterIds: owner.book.chapterIds };
      await join(other.cookie, mixed).expect(404);
    });

    it('allows 20 chats a calendar month, and removing a book gives none back', async () => {
      const { cookie, userId, book } = await onboardedUser();
      const resetsAt = '2026-12-01T00:00:00.000Z';

      // Seconds into a new UTC month, so the boundary is what's tested.
      vi.useFakeTimers({
        toFake: ['Date'],
        now: new Date('2026-11-01T00:00:05Z'),
      });

      onTestFinished(() => {
        vi.useRealTimers();
      });

      // Last month's full count doesn't carry over.
      await seedMonthlyUsage(userId, new Date('2026-10-01T00:00:00Z'), {
        sessionsCreated: 20,
      });

      await seedMonthlyUsage(userId, new Date('2026-11-01T00:00:00Z'), {
        sessionsCreated: 19,
      });

      await join(cookie, book, 0).expect(201);

      const twentyFirst = await join(cookie, book, 1).expect(429);

      expect(twentyFirst.body).toMatchObject({
        code: 'monthly-session-limit',
        used: 20,
        limit: 20,
        resetsAt,
      });

      await api('delete', `/books/${book.bookId}`, cookie).expect(204);

      const next = await seedBook(userId, { title: 'The Deluge' });
      await seedFinished(userId, next, 1);
      await join(cookie, next, 0).expect(429);

      const usage = await api('get', '/usage', cookie);

      expect(usage.body.sessions).toEqual({ used: 20, limit: 20, resetsAt });
    });

    it('needs a profile', async () => {
      const { cookie, userId } = await signUp(app);
      const book = await seedBook(userId);

      await join(cookie, book).expect(403);
    });
  });

  describe('listing', () => {
    it('lists chats latest activity first, with book, chapter and last message', async () => {
      const { cookie, book } = await onboardedUser();
      const first = (await join(cookie, book, 0).expect(201)).body.id;
      const second = (await join(cookie, book, 1).expect(201)).body.id;

      fakeAnthropicApi.reply(textReply('Margaret was mortified.'));
      await turn(cookie, first, OPENER).expect(200);

      const listed = await api('get', '/sessions', cookie).expect(200);

      expect(listed.body.nextCursor).toBeNull();

      expect(listed.body.items).toEqual([
        {
          id: first,
          status: 'ready',
          book: {
            id: book.bookId,
            title: 'The Duchess Affair',
            author: 'Ada Writer',
            coverUrl: null,
          },
          chapter: { id: book.chapterIds[0], marker: '1', name: 'chapter 1' },
          lastMessage: { role: 'assistant', text: 'Margaret was mortified.' },
          createdAt: expect.any(String),
          updatedAt: expect.any(String),
        },
        expect.objectContaining({
          id: second,
          chapter: expect.objectContaining({ name: 'chapter 2' }),
          lastMessage: null,
        }),
      ]);
    });

    it('lists only one book’s chats when asked', async () => {
      const { cookie, userId, book } = await onboardedUser();
      const other = await seedBook(userId, { title: 'Other' });
      await seedFinished(userId, other, 1);

      const mine = (await join(cookie, book).expect(201)).body.id;
      await join(cookie, other).expect(201);

      const listed = await api(
        'get',
        `/sessions?bookId=${book.bookId}`,
        cookie,
      );

      expect(listed.body.items.map(({ id }: { id: string }) => id)).toEqual([
        mine,
      ]);

      const all = await api('get', '/sessions', cookie);
      expect(all.body.items).toHaveLength(2);
    });

    it('pages through chats latest first with a cursor', async () => {
      const { cookie, userId, book } = await onboardedUser();
      const updatedAt = new Date('2026-11-10T12:00:00Z');

      // Five sessions, two sharing a timestamp, so ties are paged by id.
      await seedSessions(userId, book.bookId, [
        new Date('2026-11-01T00:00:00Z'),
        updatedAt,
        updatedAt,
        new Date('2026-11-15T00:00:00Z'),
        new Date('2026-11-20T00:00:00Z'),
      ]);

      const pages: string[][] = [];
      let cursor: string | null = null;

      do {
        const query: string = cursor ? `&cursor=${cursor}` : '';
        const page = await api('get', `/sessions?limit=2${query}`, cookie);

        expect(page.status).toBe(200);
        pages.push(page.body.items.map(({ id }: { id: string }) => id));
        cursor = page.body.nextCursor;
      } while (cursor);

      const all = await api('get', '/sessions', cookie);
      const ids = all.body.items.map(({ id }: { id: string }) => id);

      expect(all.body.nextCursor).toBeNull();
      expect(ids).toHaveLength(5);
      expect(pages.map((page) => page.length)).toEqual([2, 2, 1]);
      expect(pages.flat()).toEqual(ids);

      expect(
        all.body.items.map(({ updatedAt }: { updatedAt: string }) => updatedAt),
      ).toEqual([
        '2026-11-20T00:00:00.000Z',
        '2026-11-15T00:00:00.000Z',
        '2026-11-10T12:00:00.000Z',
        '2026-11-10T12:00:00.000Z',
        '2026-11-01T00:00:00.000Z',
      ]);
    });

    it("refuses a cursor that isn't one of the user's sessions, and a bad query", async () => {
      const owner = await startedChat();
      const other = await onboardedUser('bola@example.com');

      const statuses = await Promise.all(
        [
          [`/sessions?cursor=${owner.id}`, other.cookie],
          ['/sessions?cursor=not-an-id', owner.cookie],
          ['/sessions?bookId=not-an-id', owner.cookie],
          [
            `/sessions?limit=${SESSION_LIMITS.sessionsPageMaxSize + 1}`,
            owner.cookie,
          ],
        ].map(
          async ([path, cookie]) =>
            (await api('get', path as string, cookie as string[])).status,
        ),
      );

      expect(statuses).toEqual([400, 400, 400, 400]);
    });

    it("returns 404 for another user's session", async () => {
      const owner = await startedChat();
      const other = await onboardedUser('bola@example.com');

      await api('get', `/sessions/${owner.id}`, other.cookie).expect(404);
      await turn(other.cookie, owner.id, OPENER).expect(404);
      await api('get', '/sessions/not-an-id', other.cookie).expect(404);
    });
  });

  describe('tools', () => {
    // The output of each tool step in the chat's last reply, by tool name.
    const toolOutputs = async (id: string) => {
      const messages = await findMessages(id);

      const parts = messages.at(-1)?.parts as {
        type: string;
        input?: object;
        output?: unknown;
      }[];

      return parts
        .filter(({ type }) => type.startsWith('tool-'))
        .map(({ type, input, output }) => ({
          tool: type.slice('tool-'.length),
          input,
          output,
        }));
    };

    it('lists and reads finished chapters and their recaps', async () => {
      const { cookie, id } = await startedChat();

      await runTools(app, cookie, id, [
        { name: 'list_chapters', input: {} },
        { name: 'get_chapter', input: { position: 2 } },
        { name: 'list_recaps', input: {} },
        { name: 'get_recap', input: { position: 1 } },
      ]);

      const [list, chapter, recaps, recap] = await toolOutputs(id);

      expect(list.output).toEqual({
        chapters: [1, 2].map((position) => ({
          position,
          marker: String(position),
          name: `chapter ${position}`,
          heading: `Chapter ${position}`,
          wordCount: 12,
        })),
      });

      expect(chapter.output).toEqual({
        position: 2,
        marker: '2',
        name: 'chapter 2',
        heading: 'Chapter 2',
        text: chapterText(2),
      });

      expect(recaps.output).toEqual({
        recaps: [1, 2].map((position) => ({
          position,
          name: `chapter ${position}`,
          cast: ['Margaret', 'Celia', 'The Dowager'],
          preview: [
            'Celia: with the wrong brother. in front of everyone.',
            'The Dowager: I have never been so delighted',
          ],
        })),
      });

      const { cast, messages } = recapOutput(1);
      expect(recap.output).toEqual({ cast, messages });
    });

    it("refuses a chapter or recap the reader hasn't finished, or another book's", async () => {
      const { cookie, id, userId } = await startedChat();
      const other = await seedBook(userId, { title: 'Other' });
      await seedFinished(userId, other, 3);

      await runTools(app, cookie, id, [
        { name: 'get_chapter', input: { position: 3 } },
        { name: 'get_recap', input: { position: 3 } },
        { name: 'get_chapter', input: { position: 99 } },
      ]);

      const outputs = await toolOutputs(id);

      expect(outputs.map(({ output }) => output)).toEqual(
        Array(3).fill({
          ok: false,
          reason: 'not-read-yet',
          note: "The reader hasn't finished that chapter",
        }),
      );

      expect(JSON.stringify(outputs)).not.toContain(chapterText(3));
    });

    it("says a finished chapter's recap isn't ready while it is being written", async () => {
      const { cookie, id, book } = await startedChat();

      await getTestDatabase()
        .collection('recaps')
        .updateOne(
          { chapter: new Types.ObjectId(book.chapterIds[1]) },
          { $set: { status: 'writing' } },
        );

      await runTools(app, cookie, id, [
        { name: 'get_recap', input: { position: 2 } },
        { name: 'list_recaps', input: {} },
      ]);

      const [recap, recaps] = await toolOutputs(id);

      expect(recap.output).toMatchObject({ ok: false, reason: 'no-recap' });

      expect(
        (recaps.output as { recaps: { position: number }[] }).recaps.map(
          ({ position }) => position,
        ),
      ).toEqual([1]);
    });
  });

  it('finishes two chapters, chats about each, and lists both chats for the book', async () => {
    const { cookie, userId } = await signUp(app);
    await seedOnboarded(userId);
    const book = await seedBook(userId);

    const chapterPath = (index: number) =>
      `/books/${book.bookId}/chapters/${book.chapterIds[index]}`;

    for (const index of [0, 1]) {
      fakeAnthropicApi.reply({ kind: 'object', value: recapOutput(index + 1) });

      await api('patch', chapterPath(index), cookie)
        .send({ finished: true })
        .expect(200);

      await vi.waitFor(
        async () =>
          expect(
            (await api('get', `${chapterPath(index)}/recap`, cookie)).body
              .status,
          ).toBe('ready'),
        { timeout: 5_000, interval: 20 },
      );

      const chat = await join(cookie, book, index).expect(201);

      fakeAnthropicApi.reply(...chapterReplies());

      const opened = await turn(cookie, chat.body.id, {
        message: {
          id: `opener-${index}`,
          text: `Let's talk about chapter ${index + 1}`,
        },
      }).expect(200);

      expect(streamedText(opened.text)).toContain('What a dance.');
    }

    const listed = await api('get', `/sessions?bookId=${book.bookId}`, cookie);

    expect(
      listed.body.items.map(
        ({ chapter }: { chapter: { name: string } }) => chapter.name,
      ),
    ).toEqual(['chapter 2', 'chapter 1']);
  });

  describe('turns', () => {
    it("streams the opener's turn, reads the chapter with its display metadata and records usage", async () => {
      const { cookie, id } = await startedChat();
      fakeAnthropicApi.reply(...chapterReplies());

      const response = await turn(cookie, id, OPENER);

      expect(response.status).toBe(200);
      expect(response.headers['content-type']).toContain('text/event-stream');
      expect(streamedText(response.text)).toContain('What a dance.');

      expect(await findSession(id)).toMatchObject({
        userMessageCount: 1,
        turnStartedAt: null,
      });

      const [opener, assistant] = await findMessages(id);

      expect(opener).toMatchObject({
        uiId: 'msg-opener',
        role: 'user',
        parts: [{ type: 'text', text: OPENER.message.text }],
      });

      expect(assistant.role).toBe('assistant');

      expect(assistant.usage).toEqual({
        model: AGENT_MODEL,
        // Input includes the cached tokens read and written.
        inputTokens: 12100,
        outputTokens: 550,
        cacheReadTokens: 3500,
        cacheWriteTokens: 2000,
      });

      expect(withoutCustomParts(assistant.parts)).toEqual([
        { type: 'step-start' },
        expect.objectContaining({
          type: 'reasoning',
          text: 'Reading first.',
          providerMetadata: { anthropic: { signature: 'sig-1' } },
        }),
        expect.objectContaining({
          type: 'tool-get_chapter',
          toolCallId: 'toolu_chapter',
          state: 'output-available',
          input: getChapter,
          toolMetadata: {
            icon: 'book',
            active: 'Reading a chapter',
            done: 'Read a chapter',
            failed: "Couldn't read that chapter",
          },
          output: expect.objectContaining({
            position: 1,
            text: chapterText(1),
          }),
        }),
        { type: 'step-start' },
        expect.objectContaining({
          type: 'text',
          text: 'What a dance.',
        }),
      ]);
    });

    it('asks Haiku with medium effort, cached system messages, the tools and compaction at 90k', async () => {
      const { cookie, id } = await startedChat();
      fakeAnthropicApi.reply(textReply('Hello.'));

      await turn(cookie, id, OPENER);

      const [sent] = fakeAnthropicApi.requests;

      expect(sent.model).toBe('claude-haiku-5-5');
      expect(sent.output_config?.effort).toBe('medium');
      expect(sent.system).toHaveLength(3);
      expect(sent.system?.[1].text).toContain('The Duchess Affair');

      expect(sent.system?.[1].text).toContain(
        `"This chat's chapter":"chapter 1"`,
      );

      expect(sent.system?.[1].text).toContain(
        '"Furthest chapter the reader has finished":"chapter 2"',
      );

      expect(sent.system?.[2].text).toContain('Mysteries');
      expect(sent.system?.[2].text).toContain('Messy');

      for (const block of sent.system ?? []) {
        expect(block.cache_control).toEqual({ type: 'ephemeral' });
      }

      // The growing history is cached automatically, up to its last block.
      expect(sent.cache_control).toEqual({ type: 'ephemeral' });

      expect(sent.tools?.map(({ name }) => name).sort()).toEqual([
        'get_chapter',
        'get_recap',
        'list_chapters',
        'list_recaps',
      ]);

      expect(sent.tool_choice).toEqual({ type: 'auto' });

      expect(sent.context_management?.edits).toEqual([
        expect.objectContaining({
          type: 'compact_20260112',
          trigger: { type: 'input_tokens', value: COMPACTION_TRIGGER_TOKENS },
        }),
      ]);

      expect(fakeAnthropicApi.betas[0]).toContain('compact-2026-01-12');

      // Thinking saved under an earlier prompt or tool list is left out, not rejected.
      expect(sent.thinking).toEqual({
        type: 'adaptive',
        block_binding: { prefix_mismatch_behavior: 'drop_block' },
      });
      expect(fakeAnthropicApi.betas[0]).toContain(
        'thinking-binding-controls-2026-08-01',
      );
    });

    it('resends the stored history unchanged on the next turn', async () => {
      const { cookie, id } = await startedChat();
      fakeAnthropicApi.reply(...chapterReplies());
      await turn(cookie, id, OPENER);

      fakeAnthropicApi.reply(textReply('Sure.'));

      const next = await turn(cookie, id, {
        message: { id: 'msg-user-2', text: 'Thanks' },
      });

      expect(next.status).toBe(200);

      const sent = fakeAnthropicApi.requests[2];

      expect(sent.messages.map(({ role }) => role)).toEqual([
        'user',
        'assistant',
        'user',
        'assistant',
        'user',
      ]);

      expect(sent.messages[1].content).toEqual([
        {
          type: 'thinking',
          thinking: 'Reading first.',
          signature: 'sig-1',
        },
        expect.objectContaining({
          type: 'tool_use',
          id: 'toolu_chapter',
          name: 'get_chapter',
          input: getChapter,
        }),
      ]);

      expect(sent.messages[2].content).toEqual([
        expect.objectContaining({
          type: 'tool_result',
          tool_use_id: 'toolu_chapter',
        }),
      ]);

      // The agent reads back the chapter it read.
      expect(JSON.stringify(sent.messages[2].content)).toContain(
        chapterText(1),
      );

      expect(sent.messages[4].content).toEqual([
        expect.objectContaining({ type: 'text', text: 'Thanks' }),
      ]);

      const messages = await findMessages(id);

      expect(messages.map(({ role, uiId }) => [role, uiId])).toEqual([
        ['user', expect.any(String)],
        ['assistant', expect.any(String)],
        ['user', 'msg-user-2'],
        ['assistant', expect.any(String)],
      ]);

      expect((await findSession(id))?.userMessageCount).toBe(2);
    });

    it('stores a compaction block, sends it back and hides it from the chat', async () => {
      const { cookie, id } = await startedChat();

      fakeAnthropicApi.reply({
        kind: 'stream',
        blocks: [
          {
            type: 'compaction',
            content: 'Earlier: the user wants short answers.',
            signature: 'compaction-sig',
          },
          { type: 'text', text: 'Done.' },
        ],
      });

      await turn(cookie, id, OPENER);

      fakeAnthropicApi.reply(textReply('Again.'));
      await turn(cookie, id, { message: { id: 'msg-2', text: 'Again' } });

      expect(fakeAnthropicApi.requests[1].messages[1].content).toEqual([
        expect.objectContaining({
          type: 'compaction',
          content: 'Earlier: the user wants short answers.',
          signature: 'compaction-sig',
        }),
        expect.objectContaining({ type: 'text', text: 'Done.' }),
      ]);

      const session = await api('get', `/sessions/${id}`, cookie);
      const assistantParts = session.body.messages[1].parts;

      expect(withoutCustomParts(assistantParts)).toEqual([
        { type: 'step-start' },
        expect.objectContaining({ type: 'text', text: 'Done.' }),
      ]);

      expect(session.body.messages[1]).not.toHaveProperty('usage');
    });

    it('runs one of two overlapping turns and refuses the other with a 409', async () => {
      const { cookie, id } = await startedChat();
      const gate = deferred();

      fakeAnthropicApi.reply({
        kind: 'stream',
        blocks: [
          { type: 'text', text: 'First half. ' },
          { type: 'text', text: 'Second half.' },
        ],
        pauseAfterFirstBlock: gate.promise,
      });

      const first = turn(cookie, id, OPENER).then((response) => response);

      await vi.waitFor(
        async () => expect((await findSession(id))?.turnStartedAt).toBeTruthy(),
        { timeout: 5_000, interval: 20 },
      );

      const second = await turn(cookie, id, {
        message: { id: 'msg-2', text: 'Hello?' },
      });

      expect(second.status).toBe(409);
      expect(second.body.code).toBe('turn-running');

      const listed = await api('get', '/sessions', cookie);
      expect(listed.body.items[0].status).toBe('working');

      gate.resolve();

      expect((await first).status).toBe(200);
      expect(fakeAnthropicApi.requests).toHaveLength(1);
      expect((await findSession(id))?.turnStartedAt).toBeNull();
      // The refused message was never stored or counted.
      expect(await findMessages(id)).toHaveLength(2);
      expect((await findSession(id))?.userMessageCount).toBe(1);
    });

    it('clears every turn lock when the server starts', async () => {
      const { id } = await startedChat();
      await setSession(id, { turnStartedAt: new Date() });

      await app.get(TurnLockReset).onApplicationBootstrap();

      expect((await findSession(id))?.turnStartedAt).toBeNull();
    });

    it('refuses the 41st user message with a 429', async () => {
      const { cookie, id } = await startedChat();

      await setSession(id, {
        userMessageCount: SESSION_LIMITS.userMessagesPerSession,
      });

      const refused = await turn(cookie, id, {
        message: { id: 'msg-41', text: 'One more' },
      });

      expect(refused.status).toBe(429);
      expect(refused.body.code).toBe('session-message-limit');
      expect(fakeAnthropicApi.requests).toHaveLength(0);
    });

    it('refuses a turn without a message once everything is answered', async () => {
      const { cookie, id } = await startedChat();
      fakeAnthropicApi.reply(textReply('Hello.'));
      await turn(cookie, id, OPENER);

      const refused = await turn(cookie, id);

      expect(refused.status).toBe(400);
      expect(refused.body.code).toBe('nothing-to-answer');
      expect((await findSession(id))?.turnStartedAt).toBeNull();
    });

    it('saves nothing and releases the lock when Claude fails', async () => {
      const { cookie, id } = await startedChat();
      fakeAnthropicApi.reply({ kind: 'error', status: 400 });

      const response = await turn(cookie, id, OPENER);

      expect(response.status).toBe(200);
      expect(response.text).toContain('Something went wrong');
      expect(await findMessages(id)).toHaveLength(1);
      expect((await findSession(id))?.turnStartedAt).toBeNull();
    });

    it('drops a reply that fails after a tool step and releases the lock', async () => {
      const { cookie, id } = await startedChat();
      const [toolStep] = chapterReplies();
      fakeAnthropicApi.reply(toolStep, { kind: 'error', status: 400 });

      const response = await turn(cookie, id, OPENER);

      expect(response.text).toContain('Something went wrong');
      expect(await findMessages(id)).toHaveLength(1);
      expect((await findSession(id))?.turnStartedAt).toBeNull();
    });

    const declined: AnthropicReply = {
      kind: 'stream',
      blocks: [],
      stopReason: 'refusal',
      usage: { input_tokens: 3000, output_tokens: 0 },
    };

    it('stores nothing from an empty reply and fails the turn so it can be retried', async () => {
      const { cookie, id } = await startedChat();
      fakeAnthropicApi.reply({ kind: 'stream', blocks: [] });

      const response = await turn(cookie, id, OPENER);

      expect(response.status).toBe(200);
      expect(response.text).toContain('"type":"error"');
      expect(response.text).toContain('Something went wrong');
      expect(await findMessages(id)).toHaveLength(1);
      expect((await findSession(id))?.turnStartedAt).toBeNull();

      fakeAnthropicApi.reply(textReply('Here is your plan.'));
      const retried = await turn(cookie, id);

      expect(streamedText(retried.text)).toContain('Here is your plan.');
      expect(await findMessages(id)).toHaveLength(2);
    });

    it('takes back a declined message so the next one is answered', async () => {
      const { cookie, id } = await startedChat();
      fakeAnthropicApi.reply(textReply('Hello.'));
      await turn(cookie, id, OPENER);

      fakeAnthropicApi.reply(declined);
      const response = await turn(cookie, id, {
        message: { id: 'msg-declined', text: 'Something declined' },
      });

      expect(response.status).toBe(200);
      expect(response.text).toContain('"errorText":"reply-declined"');
      expect((await findMessages(id)).map(({ uiId }) => uiId)).not.toContain(
        'msg-declined',
      );
      expect(await findMessages(id)).toHaveLength(2);
      expect(await findSession(id)).toMatchObject({
        userMessageCount: 1,
        turnStartedAt: null,
      });

      fakeAnthropicApi.reply(textReply('Sure.'));
      const next = await turn(cookie, id, {
        message: { id: 'msg-next', text: 'Thanks' },
      });

      expect(streamedText(next.text)).toContain('Sure.');

      const sent = fakeAnthropicApi.requests.at(-1);

      expect(JSON.stringify(sent?.messages)).not.toContain(
        'Something declined',
      );
    });

    it('keeps a declined opener, so the chat is never empty', async () => {
      const { cookie, id } = await startedChat();
      fakeAnthropicApi.reply(declined);

      const response = await turn(cookie, id, OPENER);

      expect(response.text).toContain('"errorText":"first-message-declined"');
      expect(await findMessages(id)).toHaveLength(1);
      expect((await findSession(id))?.turnStartedAt).toBeNull();
    });

    it('keeps a reply declined after a tool step, so history matches what the tool read', async () => {
      const { cookie, id } = await startedChat();
      fakeAnthropicApi.reply(textReply('Hello.'));
      await turn(cookie, id, OPENER);

      const [toolStep] = chapterReplies();
      fakeAnthropicApi.reply(toolStep, declined);
      const response = await turn(cookie, id, {
        message: { id: 'msg-tool', text: 'What happened at the ball?' },
      });

      expect(response.text).not.toContain('"type":"error"');
      const messages = await findMessages(id);
      expect(messages.map(({ uiId }) => uiId)).toContain('msg-tool');
      expect(messages).toHaveLength(4);
      expect(await findSession(id)).toMatchObject({
        userMessageCount: 2,
        turnStartedAt: null,
      });
    });

    it('stores and counts a resent message only once', async () => {
      const { cookie, id } = await startedChat();
      fakeAnthropicApi.reply(textReply('Hello.'));
      await turn(cookie, id, OPENER);

      const message = { id: 'msg-user-2', text: 'Thanks' };
      fakeAnthropicApi.reply(textReply('Sure.'));
      await turn(cookie, id, { message });

      const resent = await turn(cookie, id, { message });

      expect(resent.status).toBe(400);
      expect(resent.body.code).toBe('nothing-to-answer');
      expect(await findMessages(id)).toHaveLength(4);
      expect((await findSession(id))?.userMessageCount).toBe(2);
    });

    it('stores no reply for a chat whose book was removed during the turn', async () => {
      const { cookie, id, book } = await startedChat();
      const gate = deferred();

      fakeAnthropicApi.reply({
        kind: 'stream',
        blocks: [
          { type: 'text', text: 'First half. ' },
          { type: 'text', text: 'Second half.' },
        ],
        pauseAfterFirstBlock: gate.promise,
      });

      const running = turn(cookie, id, OPENER).then((response) => response);

      await vi.waitFor(
        async () => expect((await findSession(id))?.turnStartedAt).toBeTruthy(),
        { timeout: 5_000, interval: 20 },
      );

      await request(app.getHttpServer())
        .delete(`/api/books/${book.bookId}`)
        .set('Origin', TEST_ORIGIN)
        .set('Cookie', cookie)
        .expect(204);

      gate.resolve();
      await running;

      expect(await findSession(id)).toBeNull();
      expect(await findMessages(id)).toHaveLength(0);
    });

    it('still saves the reply when the client disconnects mid-turn', async () => {
      const { cookie, id } = await startedChat();
      const gate = deferred();

      fakeAnthropicApi.reply({
        kind: 'stream',
        blocks: [
          { type: 'text', text: 'Before the drop. ' },
          { type: 'text', text: 'After the drop.' },
        ],
        pauseAfterFirstBlock: gate.promise,
      });

      const server = app.getHttpServer();

      if (!server.listening)
        await new Promise((done) => server.listen(0, done));

      const { port } = server.address() as { port: number };
      const controller = new AbortController();

      const response = await fetch(
        `http://127.0.0.1:${port}/api/sessions/${id}/turns`,
        {
          method: 'POST',
          headers: {
            Origin: TEST_ORIGIN,
            Cookie: cookie.join('; '),
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(OPENER),
          signal: controller.signal,
        },
      );

      const reader = response.body!.getReader();
      await reader.read();
      controller.abort();

      gate.resolve();

      await vi.waitFor(
        async () => {
          const messages = await findMessages(id);
          expect(messages).toHaveLength(2);

          expect(messages[1].parts).toContainEqual(
            expect.objectContaining({ type: 'text', text: 'After the drop.' }),
          );

          expect((await findSession(id))?.turnStartedAt).toBeNull();
        },
        { timeout: 5_000, interval: 20 },
      );
    });

    describe('stopping a turn', () => {
      const stop = (cookie: string[], id: string, messageId: string) =>
        api('post', `/sessions/${id}/turns/stop`, cookie).send({ messageId });

      const firstMessageId = async (id: string) =>
        (await findMessages(id))[0].uiId as string;

      const waitForTurn = (id: string) =>
        vi.waitFor(
          async () =>
            expect((await findSession(id))?.turnStartedAt).toBeTruthy(),
          { timeout: 5_000, interval: 20 },
        );

      it('stores none of a stopped reply and releases the lock', async () => {
        const { cookie, id } = await startedChat();
        const [toolStep] = chapterReplies();
        // Held open after its first block until the test ends.
        const never = deferred();
        onTestFinished(() => never.resolve());

        fakeAnthropicApi.reply(toolStep, {
          kind: 'stream',
          blocks: [
            { type: 'text', text: 'Partly written. ' },
            { type: 'text', text: 'Never sent.' },
          ],
          pauseAfterFirstBlock: never.promise,
        });

        const running = turn(cookie, id, OPENER).then((response) => response);

        await vi.waitFor(
          () => expect(fakeAnthropicApi.requests).toHaveLength(2),
          { timeout: 5_000, interval: 20 },
        );

        const stopped = await stop(cookie, id, await firstMessageId(id));

        expect(stopped.status).toBe(204);
        expect((await running).status).toBe(200);
        // The held second request to Claude was cancelled.
        expect(fakeAnthropicApi.cancelled.has(1)).toBe(true);
        // The lock is released by the time the stop is answered.
        expect((await findSession(id))?.turnStartedAt).toBeNull();
        expect(await findMessages(id)).toHaveLength(1);

        // Retry answers the same message without counting it again.
        fakeAnthropicApi.reply(textReply('Here it is.'));
        const retried = await turn(cookie, id);

        expect(retried.status).toBe(200);
        expect(await findMessages(id)).toHaveLength(2);
        expect((await findSession(id))?.userMessageCount).toBe(1);
      });

      it('answers a stop with no turn running', async () => {
        const { cookie, id } = await startedChat();

        const stopped = await stop(cookie, id, OPENER.message.id);

        expect(stopped.status).toBe(204);
      });

      it('leaves a turn answering another message running', async () => {
        const { cookie, id } = await startedChat();
        const gate = deferred();
        onTestFinished(() => gate.resolve());

        fakeAnthropicApi.reply({
          kind: 'stream',
          blocks: [
            { type: 'text', text: 'First half. ' },
            { type: 'text', text: 'Second half.' },
          ],
          pauseAfterFirstBlock: gate.promise,
        });

        const running = turn(cookie, id, OPENER).then((response) => response);
        await waitForTurn(id);

        const stopped = await stop(cookie, id, 'msg-earlier');

        expect(stopped.status).toBe(204);
        gate.resolve();
        await running;
        expect(await findMessages(id)).toHaveLength(2);
      });

      it("returns 404 for another user's session", async () => {
        const { cookie, id } = await startedChat();
        const other = await startedChat('other@example.com');
        const gate = deferred();
        onTestFinished(() => gate.resolve());

        fakeAnthropicApi.reply({
          kind: 'stream',
          blocks: [
            { type: 'text', text: 'First half. ' },
            { type: 'text', text: 'Second half.' },
          ],
          pauseAfterFirstBlock: gate.promise,
        });

        const running = turn(cookie, id, OPENER).then((response) => response);
        await waitForTurn(id);

        const refused = await stop(other.cookie, id, await firstMessageId(id));

        expect(refused.status).toBe(404);
        gate.resolve();
        await running;
        expect(await findMessages(id)).toHaveLength(2);
      });
    });
  });
});
