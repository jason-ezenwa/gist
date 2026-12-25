import type { BookDetail, SessionDetail, SessionMessage, SessionSummary } from '@gist/contracts'
import type { UIMessageChunk } from 'ai'
import { http, HttpResponse } from 'msw'
import { BOOK_ID } from '@/features/books/tests/__integration__/book-fixtures'
import { bookMidway, readyRecap } from '@/features/recaps/tests/__integration__/recap-fixtures'
import { apiUrl } from '@/test/integration/handlers'
import { server } from '@/test/integration/server'

export const SESSION_ID = 'session-abc'
export const CHAPTER_ID = 'chapter-2'

export const CHAT_PATH = `/books/${BOOK_ID}/chapters/${CHAPTER_ID}/chat`
export const CHAPTER_SESSION_URL = apiUrl(`/api/books/${BOOK_ID}/chapters/${CHAPTER_ID}/session`)

export const OPENER = 'Let’s talk about chapter 2'
export const FIRST_MESSAGE = 'Did the Dowager set this up?'
export const REPLY_TEXT = 'She moved the dance card in chapter 1.'

export const READ_METADATA = { icon: 'book', active: 'Reading chapter 1', done: 'Read chapter 1', failed: "Couldn't read that chapter" }

export function summary(overrides: Partial<SessionSummary> = {}): SessionSummary {
  return {
    id: SESSION_ID,
    status: 'ready',
    book: { id: BOOK_ID, title: 'The Duchess Affair', author: 'Clara Vane', coverUrl: null },
    chapter: { id: CHAPTER_ID, marker: '2', name: 'chapter 2' },
    lastMessage: { role: 'assistant', text: REPLY_TEXT },
    createdAt: '2026-12-10T10:00:00.000Z',
    updatedAt: '2026-12-10T10:05:00.000Z',
    ...overrides,
  }
}

export function userMessage(id: string, text: string): SessionMessage {
  return { id, role: 'user', parts: [{ type: 'text', text }] }
}

// A stored reply that read a chapter, then answered.
export function readReplyMessage(id = 'msg-reply', text = REPLY_TEXT): SessionMessage {
  return {
    id,
    role: 'assistant',
    parts: [
      { type: 'step-start' },
      { type: 'tool-get_chapter', toolCallId: `${id}-read`, state: 'output-available', input: { position: 1 }, output: { ok: true }, toolMetadata: READ_METADATA },
      { type: 'step-start' },
      { type: 'text', text, state: 'done' },
    ],
  }
}

export function detail(overrides: Partial<SessionDetail> = {}): SessionDetail {
  const { book, chapter } = summary()

  return {
    id: SESSION_ID,
    status: 'ready',
    book,
    chapter,
    userMessageCount: 1,
    messageLimit: 40,
    messages: [userMessage('msg-1', FIRST_MESSAGE), readReplyMessage()],
    ...overrides,
  }
}

// A chat just joined: nothing in it yet.
export function emptySession(): SessionDetail {
  return detail({ userMessageCount: 0, messages: [] })
}

// The chunks a turn streams: it reads a chapter, then answers.
export function readTurnChunks(messageId = 'msg-streamed', text = REPLY_TEXT): UIMessageChunk[] {
  return [
    { type: 'start', messageId },
    { type: 'start-step' },
    { type: 'tool-input-available', toolCallId: 'call-read', toolName: 'get_chapter', input: { position: 1 }, toolMetadata: READ_METADATA },
    { type: 'tool-output-available', toolCallId: 'call-read', output: { ok: true } },
    { type: 'finish-step' },
    { type: 'start-step' },
    { type: 'text-start', id: 'text-1' },
    { type: 'text-delta', id: 'text-1', delta: text },
    { type: 'text-end', id: 'text-1' },
    { type: 'finish-step' },
    { type: 'finish' },
  ]
}

const STREAM_HEADERS = { 'Content-Type': 'text/event-stream', 'x-vercel-ai-ui-message-stream': 'v1' }

// An AI SDK UI message stream, as the turns endpoint sends it. With `holdFinish`, the
// reply stays open before its `finish` chunk until the promise settles.
export function uiStream(chunks: UIMessageChunk[], holdFinish?: Promise<void>) {
  const encoder = new TextEncoder()

  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      for (const chunk of chunks) {
        if (chunk.type === 'finish' && holdFinish) await holdFinish
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(chunk)}\n\n`))
      }

      controller.enqueue(encoder.encode('data: [DONE]\n\n'))
      controller.close()
    },
  })

  return new HttpResponse(body, { headers: STREAM_HEADERS })
}

// A turn still running: sends `chunks`, then stays open until the client goes away.
export function openUiStream(chunks: UIMessageChunk[]) {
  const encoder = new TextEncoder()

  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(encoder.encode(`data: ${JSON.stringify(chunk)}\n\n`))
    },
  })

  return new HttpResponse(body, { headers: STREAM_HEADERS })
}

// A turn whose connection drops after `chunks`, as when a phone suspends the app.
export function droppedUiStream(chunks: UIMessageChunk[]) {
  const encoder = new TextEncoder()
  const pending = chunks.map((chunk) => encoder.encode(`data: ${JSON.stringify(chunk)}\n\n`))

  const body = new ReadableStream<Uint8Array>({
    pull(controller) {
      const next = pending.shift()
      if (next) controller.enqueue(next)
      else controller.error(new TypeError('Load failed'))
    },
  })

  return new HttpResponse(body, { headers: STREAM_HEADERS })
}

// The book with chapter 2's recap ready, and the chapter's chat as `session` (none: 404).
export function serveChapter(session: SessionDetail | null, book: BookDetail = bookMidway()) {
  server.use(
    http.get(apiUrl(`/api/books/${BOOK_ID}`), () => HttpResponse.json(book)),
    http.get(apiUrl(`/api/books/${BOOK_ID}/chapters/${CHAPTER_ID}/recap`), () => HttpResponse.json(readyRecap())),
    http.get(CHAPTER_SESSION_URL, () =>
      session ? HttpResponse.json(session) : HttpResponse.json({ statusCode: 404, message: 'Not Found' }, { status: 404 }),
    ),
  )
}

type Recorded = { turns: unknown[]; sessionReads: number; joins: number }

// One in-memory chapter chat; a turn appends the sent message and its reply as the server saves them.
// `initial` null: not joined yet, until Join the chat creates it. `holdFinish` is passed to uiStream.
export function serveChapterChat(
  initial: SessionDetail | null,
  turnChunks: UIMessageChunk[] = readTurnChunks(),
  holdFinish?: Promise<void>,
): Recorded {
  let session = initial
  const recorded: Recorded = { turns: [], sessionReads: 0, joins: 0 }

  serveChapter(initial)

  server.use(
    http.get(CHAPTER_SESSION_URL, () =>
      session ? HttpResponse.json(session) : HttpResponse.json({ statusCode: 404, message: 'Not Found' }, { status: 404 }),
    ),
    http.post(CHAPTER_SESSION_URL, () => {
      recorded.joins += 1
      session ??= emptySession()
      return HttpResponse.json(session, { status: recorded.joins === 1 ? 201 : 200 })
    }),
    http.get(apiUrl(`/api/sessions/${SESSION_ID}`), () => {
      recorded.sessionReads += 1
      return HttpResponse.json(session)
    }),
    http.get(apiUrl('/api/sessions'), () =>
      HttpResponse.json({ items: session ? [summary({ status: session.status })] : [], nextCursor: null }),
    ),
    http.post(apiUrl(`/api/sessions/${SESSION_ID}/turns`), async ({ request }) => {
      const body = (await request.json()) as { message?: { id: string; text: string } }
      recorded.turns.push(body)
      if (!session) return HttpResponse.json({ statusCode: 404, message: 'Not Found' }, { status: 404 })

      const sent = body.message ? [userMessage(body.message.id, body.message.text)] : []

      const start = turnChunks.find((chunk) => chunk.type === 'start')
      const text = turnChunks.find((chunk) => chunk.type === 'text-delta')
      const reply = readReplyMessage(start?.messageId ?? `reply-${recorded.turns.length}`, text?.delta ?? REPLY_TEXT)

      session = {
        ...session,
        userMessageCount: session.userMessageCount + sent.length,
        messages: [...session.messages, ...sent, reply],
      }

      return uiStream(turnChunks, holdFinish)
    }),
  )

  return recorded
}
