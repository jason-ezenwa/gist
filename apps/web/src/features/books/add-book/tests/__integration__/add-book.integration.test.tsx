import type { AddBookResponse } from '@gist/contracts'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { apiUrl } from '@/test/integration/handlers'
import { renderRoute, signInAs } from '@/test/integration/render-route'
import { server } from '@/test/integration/server'
import { BOOK_ID, bookDetail, bookFile, preview, shelfBook } from '../../../tests/__integration__/book-fixtures'

function dropArea() {
  return screen.findByLabelText(/Drop an EPUB or PDF/)
}

function serveUpload(respond: () => Promise<Response> | Response) {
  const uploads: FormData[] = []

  server.use(
    http.post(apiUrl('/api/books'), async ({ request }) => {
      uploads.push(await request.formData())
      return respond()
    }),
  )

  return uploads
}

describe('Add book (integration)', () => {
  it('uploads the book, shows its preview with the chapter run, and adds it to the shelf', async () => {
    signInAs()
    // The handler holds the upload, then holds the answer while the server "reads" the book.
    let finishUpload = () => {}
    let finishReading = () => {}

    const uploads = serveUpload(async () => {
      await new Promise<void>((resolve) => {
        finishUpload = resolve
      })

      const body = new ReadableStream<Uint8Array>({
        start(controller) {
          finishReading = () => {
            const response: AddBookResponse = { result: 'draft', book: preview() }
            controller.enqueue(new TextEncoder().encode(JSON.stringify(response)))
            controller.close()
          }
        },
      })

      return new HttpResponse(body, { status: 201, headers: { 'Content-Type': 'application/json' } })
    })

    const patches: unknown[] = []

    server.use(
      http.patch(apiUrl(`/api/books/${BOOK_ID}`), async ({ request }) => {
        patches.push(await request.json())
        return HttpResponse.json(shelfBook())
      }),
      http.get(apiUrl(`/api/books/${BOOK_ID}`), () => HttpResponse.json(bookDetail())),
    )

    const router = renderRoute('/add-book')

    await userEvent.upload(await dropArea(), bookFile())

    expect(await screen.findByRole('status', { name: 'Uploading your book' })).toBeInTheDocument()
    expect(screen.getByText('duchess.epub')).toBeInTheDocument()
    finishUpload()

    expect(await screen.findByRole('status', { name: 'Reading your book' })).toBeInTheDocument()
    expect(screen.getByText('Reading your book…')).toBeInTheDocument()
    finishReading()

    const card = await screen.findByLabelText('Book preview')
    expect(within(card).getByText('The Duchess Affair')).toBeInTheDocument()
    expect(within(card).getByText('Prologue · Chapters 1–18 · Epilogue')).toBeInTheDocument()
    expect(within(card).getByRole('img', { name: 'The Duchess Affair, generated cover' })).toBeInTheDocument()
    // jsdom's FormData can't carry Node's File through to the handler, so only the field is checked.
    expect(uploads).toHaveLength(1)
    expect(uploads[0]?.has('file')).toBe(true)

    await userEvent.click(screen.getByRole('button', { name: 'Add to my shelf' }))

    expect(await screen.findByRole('heading', { name: 'The Duchess Affair' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe(`/books/${BOOK_ID}`)
    expect(patches).toEqual([{ status: 'on-shelf' }])
  })

  it('says the book is already on the shelf and links to it, without a preview', async () => {
    signInAs()
    serveUpload(() => HttpResponse.json({ result: 'already-on-shelf', bookId: 'book-9' } satisfies AddBookResponse))
    renderRoute('/add-book')

    await userEvent.upload(await dropArea(), bookFile())

    expect(await screen.findByText('Already on your shelf')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Open the book' })).toHaveAttribute('href', '/books/book-9')
    expect(screen.queryByRole('button', { name: 'Add to my shelf' })).not.toBeInTheDocument()
  })

  it("says it couldn't read the book when the file is the problem, and takes another file", async () => {
    signInAs()
    serveUpload(() => HttpResponse.json({ statusCode: 422, code: 'book-unreadable', message: 'Unreadable' }, { status: 422 }))
    renderRoute('/add-book')

    await userEvent.upload(await dropArea(), bookFile('scan.pdf', 'application/pdf'))

    expect(await screen.findByRole('alert')).toHaveTextContent("We couldn't read this book")
    await userEvent.click(screen.getByRole('button', { name: 'Try another file' }))
    expect(await dropArea()).toBeInTheDocument()
  })

  it('asks to try again when reading fails on our side', async () => {
    signInAs()

    serveUpload(() =>
      HttpResponse.json({ statusCode: 502, code: 'book-processing-failed', message: 'Processing failed' }, { status: 502 }),
    )

    renderRoute('/add-book')

    await userEvent.upload(await dropArea(), bookFile())

    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong, try again')
  })

  it('refuses a file that is not an EPUB or PDF without uploading it', async () => {
    signInAs()
    const uploads = serveUpload(() => HttpResponse.json({}, { status: 500 }))
    renderRoute('/add-book')

    await userEvent.upload(await dropArea(), bookFile('notes.docx', 'application/msword'), { applyAccept: false })

    expect(await screen.findByRole('alert')).toHaveTextContent('Choose an EPUB or PDF')
    expect(uploads).toHaveLength(0)
  })

  it('links to the book when the same file reached the shelf while the preview was open', async () => {
    signInAs()
    serveUpload(() => HttpResponse.json({ result: 'draft', book: preview() } satisfies AddBookResponse, { status: 201 }))

    server.use(
      http.patch(apiUrl(`/api/books/${BOOK_ID}`), () =>
        HttpResponse.json({ statusCode: 409, code: 'already-on-shelf', bookId: 'book-9', message: 'Conflict' }, { status: 409 }),
      ),
    )

    renderRoute('/add-book')

    await userEvent.upload(await dropArea(), bookFile())
    await userEvent.click(await screen.findByRole('button', { name: 'Add to my shelf' }))

    expect(await screen.findByRole('link', { name: 'Open the book' })).toHaveAttribute('href', '/books/book-9')
  })
})
