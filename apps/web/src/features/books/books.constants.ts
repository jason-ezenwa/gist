import { UPLOAD_PURPOSES } from '@gist/contracts'
import type { BookCoverSize } from './books.types'

// The design's five soft colours for a book without a real cover. Each is a variant of GeneratedCover.
export const GENERATED_COVER_COLOURS = ['peach', 'sage', 'sky', 'butter', 'lilac'] as const

export const BOOK_QUERY_KEYS = {
  all: ['books'] as const,
  shelf: ['books', 'shelf'] as const,
  detail: (bookId: string) => ['books', 'detail', bookId] as const,
}

export const BOOK_UPLOAD = UPLOAD_PURPOSES.book
export const BOOK_FILE_EXTENSIONS = ['.epub', '.pdf'] as const

// What the reader sees when a book can't be added, by why.
export const BOOK_ADD_ERRORS = {
  unreadable: "We couldn't read this book",
  failed: 'Something went wrong, try again',
  'wrong-type': 'Choose an EPUB or PDF',
  'too-large': 'This file is over 50 MB',
  throttled: "You've added a lot of books this hour. Try again later",
  expired: 'This preview expired. Add the file again',
} as const

export const ALL_DIGITS = /^\d+$/
export const LEADING_THE = /^the\s+/i

export const paddingBySize: Record<BookCoverSize, string> = {
  preview: 'p-1.5',
  shelf: 'p-3.5',
  hero: 'p-4',
}
