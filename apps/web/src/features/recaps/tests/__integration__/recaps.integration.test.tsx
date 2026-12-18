import type { BookDetail, RecapResponse } from '@gist/contracts'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { chapter, shelfBook } from '@/features/books/tests/__integration__/book-fixtures'
import { apiUrl } from '@/test/integration/handlers'
import { renderRoute, signInAs } from '@/test/integration/render-route'
import { server } from '@/test/integration/server'
import { BOOK_ID, bookMidway, CAST, finished, readyRecap } from './recap-fixtures'

const BOOK_PATH = `/books/${BOOK_ID}`
const recapPath = (chapterId: string) => `${BOOK_PATH}/chapters/${chapterId}/recap`
const recapUrl = (chapterId: string) => apiUrl(`/api/books/${BOOK_ID}/chapters/${chapterId}/recap`)

const POLL_WAIT = { timeout: 5000 }

function serveBook(book: BookDetail = bookMidway()) {
  server.use(http.get(apiUrl(`/api/books/${BOOK_ID}`), () => HttpResponse.json(book)))
}

// Answers each read of the recap with the next response, keeping the last.
function serveRecap(chapterId: string, ...responses: RecapResponse[]) {
  let reads = 0

  server.use(
    http.get(recapUrl(chapterId), () => {
      const response = responses[Math.min(reads, responses.length - 1)]
      reads += 1
      return HttpResponse.json(response)
    }),
  )
}

describe('Book page recap preview (integration)', () => {
  it('shows the latest finished chapter’s preview lines, leading to its recap', async () => {
    signInAs()
    serveBook()
    const router = renderRoute(BOOK_PATH)

    const card = await screen.findByRole('link', { name: /Open the chat/ })
    expect(within(card).getByText('2 · A Most Improper Waltz')).toBeInTheDocument()
    expect(card).toHaveTextContent('Margaret: it was ONE dance')
    expect(card).toHaveTextContent('The Dowager: I have never been so delighted')
    expect(card).not.toHaveTextContent('with the wrong brother')

    serveRecap('chapter-2', readyRecap())
    await userEvent.click(card)
    await waitFor(() => expect(router.state.location.pathname).toBe(recapPath('chapter-2')))
  })

  it('switches the preview to a finished chapter whose circle is tapped', async () => {
    signInAs()
    serveBook()
    renderRoute(BOOK_PATH)

    const earlier = await screen.findByRole('button', { name: 'Chapter 1, read' })
    expect(earlier).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByRole('button', { name: 'Chapter 2, read' })).toHaveAttribute('aria-pressed', 'true')
    // Only finished chapters can be picked.
    expect(screen.queryByRole('button', { name: 'Chapter 3, up next' })).not.toBeInTheDocument()

    await userEvent.click(earlier)

    expect(earlier).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('link', { name: /Open the chat/ })).toHaveTextContent('1 · The Letter')
  })

  it('says the recap is on its way while it is written', async () => {
    signInAs()
    serveBook(bookMidway({ chapters: [finished(1, '1', 'chapter 1', 'The Letter', 'writing'), chapter(2, '2', 'chapter 2')] }))
    renderRoute(BOOK_PATH)

    expect(await screen.findByRole('link', { name: /Your recap is on its way/ })).toBeInTheDocument()
  })

  it('shows no preview before any chapter is finished', async () => {
    signInAs()
    serveBook(bookMidway({ finishedCount: 0, nextChapter: { marker: '1', name: 'chapter 1' }, chapters: [chapter(1, '1', 'chapter 1')] }))
    renderRoute(BOOK_PATH)

    expect(await screen.findByRole('button', { name: 'I’ve finished chapter 1' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Open the chat/ })).not.toBeInTheDocument()
  })
})

describe('Finishing a chapter (integration)', () => {
  it('finishes the next chapter and shows its recap as on its way, then the recap once written, without a reload', async () => {
    signInAs()
    serveBook()
    const patches: unknown[] = []

    server.use(
      http.patch(apiUrl(`/api/books/${BOOK_ID}/chapters/chapter-3`), async ({ request }) => {
        patches.push(await request.json())
        return HttpResponse.json({ chapter: finished(3, '3', 'chapter 3', 'Letters, Unsent', 'writing'), recap: { status: 'writing' } })
      }),
    )

    serveRecap('chapter-3', { status: 'writing' }, readyRecap())
    const router = renderRoute(BOOK_PATH)

    await userEvent.click(await screen.findByRole('button', { name: 'I’ve finished chapter 3' }))

    await waitFor(() => expect(router.state.location.pathname).toBe(recapPath('chapter-3')))
    expect(patches).toEqual([{ finished: true }])
    expect(await screen.findByText('Your recap is on its way')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Join the chat' })).toBeDisabled()

    expect(await screen.findByText('it was ONE dance', {}, POLL_WAIT)).toBeInTheDocument()
    expect(screen.queryByText('Your recap is on its way')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Join the chat' })).toBeEnabled()
  })

  it('keeps naming the tapped chapter until its recap opens', async () => {
    signInAs()
    let book = bookMidway()
    server.use(http.get(apiUrl(`/api/books/${BOOK_ID}`), () => HttpResponse.json(book)))

    server.use(
      http.patch(apiUrl(`/api/books/${BOOK_ID}/chapters/chapter-3`), () => {
        // Once chapter 3 is finished, the book's next chapter is 4.
        book = { ...book, nextChapter: { marker: '4', name: 'chapter 4' } }
        return HttpResponse.json({ chapter: finished(3, '3', 'chapter 3', 'Letters, Unsent', 'writing'), recap: { status: 'writing' } })
      }),
    )

    serveRecap('chapter-3', { status: 'writing' })
    const router = renderRoute(BOOK_PATH)
    const labels = new Set<string>()
    const observer = new MutationObserver(() => {
      for (const button of document.querySelectorAll('button')) if (button.textContent?.startsWith('I’ve finished')) labels.add(button.textContent)
    })
    observer.observe(document.body, { subtree: true, childList: true, characterData: true })

    await userEvent.click(await screen.findByRole('button', { name: 'I’ve finished chapter 3' }))
    await waitFor(() => expect(router.state.location.pathname).toBe(recapPath('chapter-3')))
    observer.disconnect()

    expect([...labels]).toEqual(['I’ve finished chapter 3'])
  })

  it('says so when the chapter was already finished elsewhere', async () => {
    signInAs()
    serveBook()

    server.use(
      http.patch(apiUrl(`/api/books/${BOOK_ID}/chapters/chapter-3`), () =>
        HttpResponse.json({ statusCode: 409, code: 'chapter-not-next', message: 'Not next' }, { status: 409 }),
      ),
    )

    const router = renderRoute(BOOK_PATH)
    await userEvent.click(await screen.findByRole('button', { name: 'I’ve finished chapter 3' }))

    expect(await screen.findByText('That chapter was already finished.')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe(BOOK_PATH)
  })

  it('says when the monthly chapter limit is reached', async () => {
    signInAs()
    serveBook()

    server.use(
      http.patch(apiUrl(`/api/books/${BOOK_ID}/chapters/chapter-3`), () =>
        HttpResponse.json(
          { code: 'monthly-chapter-limit', message: 'Limit', used: 40, limit: 40, resetsAt: '2027-01-01T00:00:00.000Z' },
          { status: 429 },
        ),
      ),
    )

    const router = renderRoute(BOOK_PATH)
    await userEvent.click(await screen.findByRole('button', { name: 'I’ve finished chapter 3' }))

    expect(await screen.findByText("You've finished all 40 chapters for this month. More on January 1.")).toBeInTheDocument()
    expect(router.state.location.pathname).toBe(BOOK_PATH)
  })
})

describe('Finishing a chapter while the cached book is behind (integration)', () => {
  // Chapters 1 and 2 finished on the server. `finishedElsewhere` finishes chapter 3 too, as another device would.
  function serveChangingBook() {
    let book = bookMidway()
    const patches: string[] = []

    server.use(
      http.get(apiUrl(`/api/books/${BOOK_ID}`), () => HttpResponse.json(book)),
      http.get(apiUrl('/api/books'), () =>
        HttpResponse.json([shelfBook({ chapterCount: 3, finishedCount: book.finishedCount, nextChapter: book.nextChapter })]),
      ),
      http.patch(apiUrl(`/api/books/${BOOK_ID}/chapters/:chapterId`), ({ params }) => {
        patches.push(String(params.chapterId))
        return HttpResponse.json({ chapter: finished(3, '3', 'chapter 3', 'Letters, Unsent', 'writing'), recap: { status: 'writing' } })
      }),
    )

    serveRecap('chapter-3', { status: 'writing' })

    return {
      patches,
      setBook: (next: BookDetail) => {
        book = next
      },
    }
  }

  it('finishes the chapter the shelf names, even when the book was cached a chapter behind', async () => {
    signInAs()
    const server = serveChangingBook()
    server.setBook(bookMidway({ finishedCount: 1, nextChapter: { marker: '2', name: 'chapter 2' }, chapters: [finished(1, '1', 'chapter 1'), chapter(2, '2', 'chapter 2'), chapter(3, '3', 'chapter 3')] }))
    const router = renderRoute(BOOK_PATH)
    expect(await screen.findByRole('button', { name: 'I’ve finished chapter 2' })).toBeInTheDocument()

    // Chapter 2 is finished on another device; the shelf is read fresh, the book stays cached.
    server.setBook(bookMidway())
    await router.navigate('/home')
    await userEvent.click(await screen.findByRole('button', { name: 'I’ve finished chapter 3' }))

    await waitFor(() => expect(router.state.location.pathname).toBe(recapPath('chapter-3')))
    expect(server.patches).toEqual(['chapter-3'])
  })

  it('does not finish a chapter already finished elsewhere, and catches the page up', async () => {
    signInAs()
    const server = serveChangingBook()
    renderRoute(BOOK_PATH)
    const button = await screen.findByRole('button', { name: 'I’ve finished chapter 3' })

    server.setBook(bookMidway({ finishedCount: 3, nextChapter: null, chapters: [finished(1, '1', 'chapter 1'), finished(2, '2', 'chapter 2'), finished(3, '3', 'chapter 3')] }))
    // Toasts outlive a test, so count this one's on top of any left from before.
    const shown = screen.queryAllByText('That chapter was already finished.').length
    await userEvent.click(button)

    await waitFor(() => expect(screen.queryAllByText('That chapter was already finished.')).toHaveLength(shown + 1))
    await waitFor(() => expect(screen.queryByRole('button', { name: /I’ve finished/ })).not.toBeInTheDocument())
    expect(server.patches).toEqual([])
  })
})

describe('Recap page (integration)', () => {
  it('shows the recap as the cast’s chat, coloured by cast position, with what they deleted and when they left', async () => {
    signInAs()
    serveBook()
    serveRecap('chapter-2', readyRecap())
    renderRoute(recapPath('chapter-2'))

    expect(await screen.findByRole('heading', { name: '2 · A Most Improper Waltz' })).toBeInTheDocument()
    const recap = await screen.findByRole('list', { name: 'Recap' })
    expect(within(recap).getByText('with the wrong brother. in front of everyone.')).toBeInTheDocument()
    expect(within(recap).getByText('Margaret deleted 2 messages')).toBeInTheDocument()
    expect(within(recap).getByText('The Dowager has left the chat')).toBeInTheDocument()

    const cast = screen.getByRole('img', { name: `Cast: ${CAST.join(', ')}` })
    const tones = [...cast.querySelectorAll('[data-slot=avatar-fallback]')].map((avatar) => [avatar.textContent, avatar.getAttribute('data-tone')])

    expect(tones).toEqual([
      ['M', 'secondary'],
      ['C', 'primary'],
      ['D', 'brand'],
      ['A', 'card'],
    ])

    expect(screen.getByRole('button', { name: 'Join the chat' })).toBeEnabled()
  })

  it('offers Try again for a failed recap, with Join the chat disabled, and writes it again', async () => {
    signInAs()
    serveBook()
    const retries: string[] = []
    let recap: RecapResponse = { status: 'failed' }

    server.use(
      http.get(recapUrl('chapter-2'), () => {
        const answer = recap
        // Written by the next read after the retry.
        if (recap.status === 'writing') recap = readyRecap()
        return HttpResponse.json(answer)
      }),
      http.post(recapUrl('chapter-2'), () => {
        retries.push('chapter-2')
        recap = { status: 'writing' }
        return HttpResponse.json(recap)
      }),
    )

    renderRoute(recapPath('chapter-2'))

    expect(await screen.findByText("We couldn't write this recap")).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Join the chat' })).toBeDisabled()

    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))

    expect(retries).toEqual(['chapter-2'])
    expect(await screen.findByText('Your recap is on its way')).toBeInTheDocument()
    expect(await screen.findByText('it was ONE dance', {}, POLL_WAIT)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Join the chat' })).toBeEnabled()
  })

  it('says when the chapter is not one of the book’s', async () => {
    signInAs()
    serveBook()
    server.use(http.get(recapUrl('chapter-9'), () => HttpResponse.json({ statusCode: 404, message: 'Not Found' }, { status: 404 })))
    renderRoute(recapPath('chapter-9'))

    expect(await screen.findByText("We couldn't find this chapter.")).toBeInTheDocument()
  })
})
