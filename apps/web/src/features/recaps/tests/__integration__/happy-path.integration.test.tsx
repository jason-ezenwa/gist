import type { BookChapter, BookDetail, RecapResponse, SessionDetail, SessionMessage, SessionSummary } from '@gist/contracts'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { BOOK_ID, bookDetail, chapter, shelfBook } from '@/features/books/tests/__integration__/book-fixtures'
import { readTurnChunks, uiStream, userMessage } from '@/features/sessions/tests/__integration__/session-fixtures'
import { apiUrl } from '@/test/integration/handlers'
import { renderRoute, signInAs } from '@/test/integration/render-route'
import { server } from '@/test/integration/server'
import { readyRecap, recapSummary } from './recap-fixtures'

const OTHER_BOOK = shelfBook({ id: 'book-2', title: 'Small Fires' })
const POLL_WAIT = { timeout: 5000 }
// Two recaps are each polled for in real time, so the whole flow needs longer than Vitest's 5 seconds.
const FLOW_TIMEOUT = 15_000

// The API as one reader's data: finishing a chapter starts its recap, which is written by the next read;
// joining creates the chapter's chat, and each turn stores the message and a reply about that chapter.
function serveReader() {
  const chapters: BookChapter[] = [chapter(1, '1', 'chapter 1'), chapter(2, '2', 'chapter 2'), chapter(3, '3', 'chapter 3')]
  const recaps = new Map<string, RecapResponse>()
  const sessions = new Map<string, SessionDetail>()

  let updatedAt = 0

  const book = (): BookDetail => {
    const finishedCount = chapters.filter((item) => item.finishedAt).length
    const next = chapters.find((item) => !item.finishedAt)

    return bookDetail({
      chapterCount: chapters.length,
      finishedCount,
      nextChapter: next ? { marker: next.marker, name: next.name } : null,
      chapters: chapters.map((item) => ({ ...item, recap: item.finishedAt ? recapSummary(recaps.get(item.id)?.status) : null })),
    })
  }

  const summaryOf = (session: SessionDetail, at: number): SessionSummary & { at: number } => {
    const last = session.messages.at(-1)
    const text = last ? (last.parts as { type: string; text?: string }[]).find((part) => part.type === 'text')?.text ?? '' : ''
    return { id: session.id, status: session.status, book: session.book, chapter: session.chapter, lastMessage: last ? { role: last.role, text } : null, createdAt: '', updatedAt: '', at }
  }

  const touched = new Map<string, number>()

  server.use(
    http.get(apiUrl('/api/books'), () => HttpResponse.json([shelfBook(), OTHER_BOOK])),
    http.get(apiUrl(`/api/books/${BOOK_ID}`), () => HttpResponse.json(book())),
    http.patch(apiUrl(`/api/books/${BOOK_ID}/chapters/:chapterId`), ({ params }) => {
      const target = chapters.find((item) => item.id === params.chapterId)

      if (!target || chapters.find((item) => !item.finishedAt) !== target) {
        return HttpResponse.json({ statusCode: 409, code: 'chapter-not-next' }, { status: 409 })
      }

      target.finishedAt = '2026-12-15T10:00:00.000Z'
      recaps.set(target.id, { status: 'writing' })
      return HttpResponse.json({ chapter: { ...target, recap: recapSummary('writing') }, recap: { status: 'writing' } })
    }),
    http.get(apiUrl(`/api/books/${BOOK_ID}/chapters/:chapterId/recap`), ({ params }) => {
      const id = String(params.chapterId)
      const recap = recaps.get(id)
      if (!recap) return HttpResponse.json({ statusCode: 404 }, { status: 404 })
      // Written in the background by the time it is asked for again.
      if (recap.status === 'writing') recaps.set(id, readyRecap())
      return HttpResponse.json(recap)
    }),
    http.get(apiUrl(`/api/books/${BOOK_ID}/chapters/:chapterId/session`), ({ params }) => {
      const session = sessions.get(String(params.chapterId))
      return session ? HttpResponse.json(session) : HttpResponse.json({ statusCode: 404 }, { status: 404 })
    }),
    http.post(apiUrl(`/api/books/${BOOK_ID}/chapters/:chapterId/session`), ({ params }) => {
      const id = String(params.chapterId)
      if (recaps.get(id)?.status !== 'ready') return HttpResponse.json({ statusCode: 409, code: 'recap-not-ready' }, { status: 409 })
      const target = chapters.find((item) => item.id === id)
      if (!target) return HttpResponse.json({ statusCode: 404 }, { status: 404 })

      const created: SessionDetail = sessions.get(id) ?? {
        id: `session-${id}`,
        status: 'ready',
        book: { id: BOOK_ID, title: 'The Duchess Affair', author: 'Clara Vane', coverUrl: null },
        chapter: { id, marker: target.marker, name: target.name },
        userMessageCount: 0,
        messageLimit: 40,
        messages: [],
      }

      sessions.set(id, created)
      return HttpResponse.json(created, { status: 201 })
    }),
    http.get(apiUrl('/api/sessions/:sessionId'), ({ params }) => {
      const session = [...sessions.values()].find((item) => item.id === params.sessionId)
      return session ? HttpResponse.json(session) : HttpResponse.json({ statusCode: 404 }, { status: 404 })
    }),
    http.post(apiUrl('/api/sessions/:sessionId/turns'), async ({ params, request }) => {
      const body = (await request.json()) as { message: { id: string; text: string } }
      const [chapterId, session] = [...sessions.entries()].find(([, item]) => item.id === params.sessionId) ?? []
      if (!chapterId || !session) return HttpResponse.json({ statusCode: 404 }, { status: 404 })

      const text = `Here is what happened in ${session.chapter?.name}.`
      const reply: SessionMessage = { id: `reply-${chapterId}`, role: 'assistant', parts: [{ type: 'text', text }] }
      sessions.set(chapterId, { ...session, userMessageCount: 1, messages: [userMessage(body.message.id, body.message.text), reply] })
      updatedAt += 1
      touched.set(chapterId, updatedAt)
      return uiStream(readTurnChunks(`reply-${chapterId}`, text))
    }),
    http.get(apiUrl('/api/sessions'), ({ request }) => {
      const bookId = new URL(request.url).searchParams.get('bookId')

      const items = [...sessions.entries()]
        .filter(([, session]) => !bookId || session.book.id === bookId)
        .map(([chapterId, session]) => summaryOf(session, touched.get(chapterId) ?? 0))
        .sort((a, b) => b.at - a.at)
        .map(({ at: _at, ...item }) => item)

      return HttpResponse.json({ items, nextCursor: null })
    }),
  )
}

// From the book page: finish the next chapter, wait for its recap, join its chat and see the reply.
async function finishAndChat(chapterName: string) {
  await userEvent.click(await screen.findByRole('button', { name: `I’ve finished ${chapterName}` }))
  await screen.findByRole('button', { name: 'Join the chat' })
  const join = screen.getByRole('button', { name: 'Join the chat' })
  await waitFor(() => expect(join).toBeEnabled(), POLL_WAIT)
  expect(screen.getByText('it was ONE dance')).toBeInTheDocument()
  await userEvent.click(join)

  // The chat redraws from the stored session once the reply lands, so each check finds the text afresh.
  await waitFor(() => expect(screen.getByText(`Here is what happened in ${chapterName}.`)).toBeInTheDocument())
  expect(screen.getByText(`Let’s talk about ${chapterName}`)).toBeInTheDocument()
}

describe('Recaps and chapter chat, end to end (integration)', () => {
  it('finishes two chapters, chats about each, and finds both chats under the book in the Chats tab', async () => {
    signInAs()
    serveReader()
    renderRoute(`/books/${BOOK_ID}`)

    await finishAndChat('chapter 1')

    await userEvent.click(screen.getByRole('link', { name: 'Back to The Duchess Affair' }))
    await waitFor(() => expect(screen.getByRole('link', { name: /Open the chat/ })).toHaveTextContent('Margaret: it was ONE dance'))

    await finishAndChat('chapter 2')

    const tabBar = screen.getAllByRole('navigation', { name: 'Main' }).at(-1)
    if (!tabBar) throw new Error('No tab bar')
    await userEvent.click(within(tabBar).getByRole('link', { name: 'Chats' }))
    await userEvent.click(await screen.findByRole('tab', { name: 'The Duchess Affair' }))

    await waitFor(() => {
      const rows = within(screen.getByRole('list', { name: 'Chats' })).getAllByRole('link')

      expect(rows.map((row) => row.getAttribute('href'))).toEqual([
        `/books/${BOOK_ID}/chapters/chapter-2/chat`,
        `/books/${BOOK_ID}/chapters/chapter-1/chat`,
      ])
    })

    await userEvent.click(screen.getByRole('tab', { name: 'Small Fires' }))
    expect(await screen.findByText('No chats yet')).toBeInTheDocument()
  }, FLOW_TIMEOUT)
})
