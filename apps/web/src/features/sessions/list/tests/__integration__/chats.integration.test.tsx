import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { shelfBook } from '@/features/books/tests/__integration__/book-fixtures'
import { apiUrl } from '@/test/integration/handlers'
import { renderRoute, signInAs } from '@/test/integration/render-route'
import { server } from '@/test/integration/server'
import { summary } from '../../../tests/__integration__/session-fixtures'

const SMALL_FIRES = { id: 'book-2', title: 'Small Fires', author: 'Ama Osei', coverUrl: null }

const DUCHESS_CHATS = [
  summary({ id: 'chat-7', chapter: { id: 'chapter-7', marker: '7', name: 'chapter 7' }, lastMessage: { role: 'assistant', text: 'Ask me again after chapter 8.' } }),
  summary({ id: 'chat-6', chapter: { id: 'chapter-6', marker: '6', name: 'chapter 6' }, lastMessage: { role: 'assistant', text: 'The Dowager planned that waltz.' } }),
]

const FIRES_CHAT = summary({
  id: 'chat-11',
  book: SMALL_FIRES,
  chapter: { id: 'chapter-11', marker: 'Pro', name: 'the prologue' },
  lastMessage: { role: 'user', text: 'So the fire at the mill was not the first?' },
})

function serveChats() {
  server.use(
    http.get(apiUrl('/api/books'), () => HttpResponse.json([shelfBook(), shelfBook({ id: SMALL_FIRES.id, title: SMALL_FIRES.title })])),
    http.get(apiUrl('/api/sessions'), ({ request }) => {
      const bookId = new URL(request.url).searchParams.get('bookId')
      const items = bookId === 'book-1' ? DUCHESS_CHATS : bookId === SMALL_FIRES.id ? [FIRES_CHAT] : [DUCHESS_CHATS[0], FIRES_CHAT, DUCHESS_CHATS[1]]
      return HttpResponse.json({ items, nextCursor: null })
    }),
  )
}

// Each row reads its cover (generated covers show initials), then the book, chapter and last message.
const rowTexts = () =>
  within(screen.getByRole('list', { name: 'Chats' }))
    .getAllByRole('link')
    .map((link) => link.textContent)

describe('Chats tab (integration)', () => {
  it('lists every chapter chat newest first, with the book, the chapter and the last message', async () => {
    signInAs()
    serveChats()
    renderRoute('/sessions')

    await screen.findByRole('list', { name: 'Chats' })

    expect(rowTexts()).toEqual([
      'TDThe Duchess AffairCh 7Ask me again after chapter 8.',
      'SFSmall FiresProSo the fire at the mill was not the first?',
      'TDThe Duchess AffairCh 6The Dowager planned that waltz.',
    ])

    expect(screen.getByRole('link', { name: /Ch 7/ })).toHaveAttribute('href', '/books/book-1/chapters/chapter-7/chat')
    expect(screen.getByRole('tab', { name: 'All' })).toHaveAttribute('aria-selected', 'true')
  })

  it('filters to one book’s chats from its chip, and back to all', async () => {
    signInAs()
    serveChats()
    renderRoute('/sessions')

    await screen.findByRole('list', { name: 'Chats' })
    await userEvent.click(screen.getByRole('tab', { name: 'The Duchess Affair' }))

    await waitFor(() => expect(rowTexts()).toHaveLength(2))
    expect(rowTexts().every((text) => text?.startsWith('TDThe Duchess Affair'))).toBe(true)

    await userEvent.click(screen.getByRole('tab', { name: 'Small Fires' }))
    await waitFor(() => expect(rowTexts()).toEqual(['SFSmall FiresProSo the fire at the mill was not the first?']))

    await userEvent.click(screen.getByRole('tab', { name: 'All' }))
    await waitFor(() => expect(rowTexts()).toHaveLength(3))
  })

  it('says when there are no chats yet', async () => {
    signInAs()
    renderRoute('/sessions')

    expect(await screen.findByText('No chats yet')).toBeInTheDocument()
  })

  it('shows more chats a page at a time', async () => {
    signInAs()

    server.use(
      http.get(apiUrl('/api/sessions'), ({ request }) => {
        const cursor = new URL(request.url).searchParams.get('cursor')
        return HttpResponse.json(cursor ? { items: [DUCHESS_CHATS[1]], nextCursor: null } : { items: [DUCHESS_CHATS[0]], nextCursor: 'chat-7' })
      }),
    )

    renderRoute('/sessions')

    expect(await screen.findByRole('link', { name: /Ch 7/ })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Show more' }))

    expect(await screen.findByRole('link', { name: /Ch 6/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Show more' })).not.toBeInTheDocument()
  })
})
