import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { apiUrl } from '@/test/integration/handlers'
import { renderRoute, signInAs } from '@/test/integration/render-route'
import { server } from '@/test/integration/server'
import { REPLY_TEXT, summary } from '@/features/sessions/tests/__integration__/session-fixtures'
import { BOOK_ID, bookDetail, shelfBook } from '../../../tests/__integration__/book-fixtures'

const BOOK_PATH = `/books/${BOOK_ID}`

function serveBook() {
  server.use(http.get(apiUrl(`/api/books/${BOOK_ID}`), () => HttpResponse.json(bookDetail())))
}

describe('Book page (integration)', () => {
  it('shows a circle per chapter, the first up next and the rest locked, and offers to finish the one up next', async () => {
    signInAs()
    serveBook()
    renderRoute(BOOK_PATH)

    expect(await screen.findByRole('heading', { name: 'The Duchess Affair' })).toBeInTheDocument()
    const circles = within(screen.getByRole('list', { name: 'Chapters' })).getAllByRole('listitem')

    expect(circles.map((circle) => circle.getAttribute('aria-label'))).toEqual([
      'The prologue, up next',
      'Chapter 1, locked',
      'Chapter 2, locked',
    ])

    expect(circles.map((circle) => circle.textContent)).toEqual(['Pro', '1', '2'])
    expect(screen.getByRole('meter', { name: '0 of 3 chapters finished' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'I’ve finished the prologue' })).toBeEnabled()
  })

  it('removes the book from the shelf after the confirm step, then goes back to the shelf', async () => {
    signInAs()
    serveBook()
    let shelf = [shelfBook()]
    const deletes: string[] = []

    server.use(
      http.get(apiUrl('/api/books'), () => HttpResponse.json(shelf)),
      http.delete(apiUrl(`/api/books/${BOOK_ID}`), () => {
        deletes.push(BOOK_ID)
        shelf = []
        return new HttpResponse(null, { status: 204 })
      }),
    )

    const router = renderRoute(BOOK_PATH)

    await userEvent.click(await screen.findByRole('button', { name: 'Book settings' }))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Remove from shelf' }))

    const dialog = await screen.findByRole('dialog', { name: 'Remove from shelf?' })
    expect(within(dialog).getByText("The Duchess Affair and everything about it (including chats) will be deleted. This can't be undone.")).toBeInTheDocument()
    expect(deletes).toEqual([])
    await userEvent.click(within(dialog).getByRole('button', { name: 'Remove' }))

    await waitFor(() => expect(router.state.location.pathname).toBe('/home'))
    expect(deletes).toEqual([BOOK_ID])
    expect(await screen.findByText('Your shelf is empty')).toBeInTheDocument()
  })

  it('takes the book’s chats off the Chats tab straight away once it is removed', async () => {
    signInAs()
    serveBook()
    let removed = false
    const otherChat = summary({ id: 'chat-other', book: { id: 'book-2', title: 'Small Fires', author: 'Ama Osei', coverUrl: null }, lastMessage: { role: 'user', text: 'Who lit the mill?' } })

    server.use(
      http.get(apiUrl('/api/sessions'), () => HttpResponse.json({ items: removed ? [otherChat] : [summary(), otherChat], nextCursor: null })),
      http.delete(apiUrl(`/api/books/${BOOK_ID}`), () => {
        removed = true
        return new HttpResponse(null, { status: 204 })
      }),
    )

    const router = renderRoute('/sessions')
    expect(await screen.findByText(REPLY_TEXT)).toBeInTheDocument()

    await router.navigate(BOOK_PATH)
    await userEvent.click(await screen.findByRole('button', { name: 'Book settings' }))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Remove from shelf' }))
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Remove' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/home'))

    await router.navigate('/sessions')

    // The list shows its first rows without the removed book's chat, not even from the cache.
    expect(await screen.findByText('Who lit the mill?')).toBeInTheDocument()
    expect(screen.queryByText(REPLY_TEXT)).not.toBeInTheDocument()
    await waitFor(() => expect(screen.getAllByRole('link', { name: /Small Fires/ })).toHaveLength(1))
    expect(screen.queryByText(REPLY_TEXT)).not.toBeInTheDocument()
  })

  it('keeps the book when the confirm step is cancelled', async () => {
    signInAs()
    serveBook()
    const router = renderRoute(BOOK_PATH)

    await userEvent.click(await screen.findByRole('button', { name: 'Book settings' }))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Remove from shelf' }))
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Cancel' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(router.state.location.pathname).toBe(BOOK_PATH)
  })

  it('says when the book is not on the shelf', async () => {
    signInAs()

    server.use(
      http.get(apiUrl(`/api/books/${BOOK_ID}`), () =>
        HttpResponse.json({ statusCode: 404, message: 'Not Found' }, { status: 404 }),
      ),
    )

    renderRoute(BOOK_PATH)

    expect(await screen.findByText("We couldn't find this book.")).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back to your shelf' })).toHaveAttribute('href', '/home')
  })
})
