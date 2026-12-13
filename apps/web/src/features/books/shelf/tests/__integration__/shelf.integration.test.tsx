import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { apiUrl } from '@/test/integration/handlers'
import { renderRoute, signInAs } from '@/test/integration/render-route'
import { server } from '@/test/integration/server'
import { shelfBook } from '../../../tests/__integration__/book-fixtures'

describe('Shelf (integration)', () => {
  it('shows the first book as Reading now, with its buttons waiting on recaps, and grids the rest', async () => {
    signInAs()

    server.use(
      http.get(apiUrl('/api/books'), () =>
        HttpResponse.json([
          shelfBook({ coverUrl: 'https://covers.test/duchess.jpg' }),
          shelfBook({ id: 'book-2', title: 'Small Fires', nextChapter: { marker: '1', name: 'chapter 1' } }),
          shelfBook({ id: 'book-3', title: 'Salt and Iron' }),
        ]),
      ),
    )

    renderRoute('/home')

    const readingNow = await screen.findByRole('region', { name: 'Reading now' })
    expect(within(readingNow).getByRole('heading', { name: 'The Duchess Affair' })).toBeInTheDocument()

    expect(within(readingNow).getByRole('img', { name: 'Cover of The Duchess Affair' })).toHaveAttribute(
      'src',
      'https://covers.test/duchess.jpg',
    )

    expect(within(readingNow).getByRole('meter', { name: '0 of 3 chapters finished' })).toHaveValue(0)
    expect(within(readingNow).getByRole('button', { name: 'I’ve finished the prologue' })).toBeDisabled()
    expect(within(readingNow).getByRole('button', { name: 'Chat about this book' })).toBeDisabled()

    const grid = screen.getByRole('region', { name: 'On your shelf' })
    const books = within(grid).getAllByRole('link')
    expect(books.map((link) => link.getAttribute('href'))).toEqual(['/books/book-2', '/books/book-3'])
    expect(within(grid).getByRole('img', { name: 'Small Fires, generated cover' })).toBeInTheDocument()
  })

  it('has no grid when the only book is Reading now', async () => {
    signInAs()
    server.use(http.get(apiUrl('/api/books'), () => HttpResponse.json([shelfBook()])))
    renderRoute('/home')

    expect(await screen.findByRole('region', { name: 'Reading now' })).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'On your shelf' })).not.toBeInTheDocument()
  })

  it('says the shelf is empty and leads to Add book', async () => {
    signInAs()
    const router = renderRoute('/home')

    expect(await screen.findByText('Your shelf is empty')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('link', { name: 'Add a book' }))

    expect(router.state.location.pathname).toBe('/add-book')
  })
})
