import type { BookChapter, BookDetail, ChapterRecapSummary, RecapMessage, RecapResponse, RecapTextMessage } from '@gist/contracts'
import { BOOK_ID, bookDetail, chapter } from '@/features/books/tests/__integration__/book-fixtures'

export const CAST = ['Margaret', 'Celia', 'The Dowager', 'Lord Ashby']

export const RECAP_MESSAGES: RecapMessage[] = [
  { kind: 'text', from: 'Margaret', text: 'it was ONE dance' },
  { kind: 'text', from: 'Celia', text: 'with the wrong brother. in front of everyone.' },
  { kind: 'deleted', from: 'Margaret', count: 2 },
  { kind: 'text', from: 'Lord Ashby', text: 'I was standing right there' },
  { kind: 'text', from: 'The Dowager', text: 'I have never been so delighted' },
  { kind: 'left', from: 'The Dowager' },
]

export const PREVIEW = [0, 4]

export function readyRecap(): RecapResponse {
  return { status: 'ready', cast: CAST, messages: RECAP_MESSAGES, preview: PREVIEW }
}

export function recapSummary(status: RecapResponse['status'] = 'ready'): ChapterRecapSummary {
  if (status !== 'ready') return { status }
  return { status, cast: CAST, preview: PREVIEW.map((index) => RECAP_MESSAGES[index] as RecapTextMessage) }
}

// A chapter the reader finished, with its recap in `status`.
export function finished(position: number, marker: string, name: string, heading = name, status: RecapResponse['status'] = 'ready'): BookChapter {
  return { ...chapter(position, marker, name), heading, finishedAt: '2026-12-10T10:00:00.000Z', recap: recapSummary(status) }
}

// Chapters 1 and 2 finished (2 last, "A Most Improper Waltz"), chapter 3 up next.
export function bookMidway(overrides: Partial<BookDetail> = {}): BookDetail {
  return bookDetail({
    chapterCount: 3,
    finishedCount: 2,
    nextChapter: { marker: '3', name: 'chapter 3' },
    chapters: [
      finished(1, '1', 'chapter 1', 'The Letter'),
      finished(2, '2', 'chapter 2', 'A Most Improper Waltz'),
      chapter(3, '3', 'chapter 3'),
    ],
    ...overrides,
  })
}

export { BOOK_ID }
