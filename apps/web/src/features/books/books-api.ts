import type { AddBookResponse, AddToShelfRequest, BookDetail, ShelfBook } from '@gist/contracts'
import { queryOptions } from '@tanstack/react-query'
import { apiFetch } from '@/lib/api/api-fetch'
import { apiUpload } from '@/lib/api/api-upload'
import type { UploadProgress } from '@/lib/api/api.types'
import { RECAP_POLL_INTERVAL_MS } from '@/features/recaps/recaps.constants'
import { BOOK_QUERY_KEYS } from './books.constants'
import { withBookType } from './books.utils'

function bookUrl(bookId: string): string {
  return `/api/books/${encodeURIComponent(bookId)}`
}

// On-shelf books only; the first is Reading now.
export const shelfQueryOptions = queryOptions({
  queryKey: BOOK_QUERY_KEYS.shelf,
  queryFn: () => apiFetch<ShelfBook[]>('/api/books'),
})

// Asked for again while any recap is being written, so its preview shows without a reload.
export function bookQueryOptions(bookId: string) {
  return queryOptions({
    queryKey: BOOK_QUERY_KEYS.detail(bookId),
    queryFn: () => apiFetch<BookDetail>(bookUrl(bookId)),
    refetchInterval: (query) =>
      query.state.data?.chapters.some((chapter) => chapter.recap?.status === 'writing') ? RECAP_POLL_INTERVAL_MS : false,
  })
}

// One request uploads and reads the book into a draft, or finds it already on the shelf.
export function uploadBook(
  file: File,
  options: { onProgress: (progress: UploadProgress) => void; onUploaded: () => void; signal: AbortSignal },
): Promise<AddBookResponse> {
  const body = new FormData()
  body.append('file', withBookType(file))
  return apiUpload<AddBookResponse>('/api/books', body, options)
}

export function addToShelf(bookId: string): Promise<ShelfBook> {
  const request: AddToShelfRequest = { status: 'on-shelf' }
  return apiFetch<ShelfBook>(bookUrl(bookId), { method: 'PATCH', body: JSON.stringify(request) })
}

export function removeBook(bookId: string): Promise<void> {
  return apiFetch<void>(bookUrl(bookId), { method: 'DELETE' })
}
