import type { BookChapter, BookDetail, BookPreview, ShelfBook } from '@gist/contracts'

export const BOOK_ID = 'book-1'

export function preview(overrides: Partial<BookPreview> = {}): BookPreview {
  return {
    id: BOOK_ID,
    title: 'The Duchess Affair',
    author: 'Clara Vane',
    chapterCount: 20,
    coverUrl: null,
    chapters: [
      { marker: 'Pro', name: 'the prologue' },
      ...Array.from({ length: 18 }, (_, i) => ({ marker: String(i + 1), name: `chapter ${i + 1}` })),
      { marker: 'Epi', name: 'the epilogue' },
    ],
    ...overrides,
  }
}

export function shelfBook(overrides: Partial<ShelfBook> = {}): ShelfBook {
  return {
    id: BOOK_ID,
    title: 'The Duchess Affair',
    author: 'Clara Vane',
    coverUrl: null,
    chapterCount: 3,
    finishedCount: 0,
    nextChapter: { marker: 'Pro', name: 'the prologue' },
    ...overrides,
  }
}

export function chapter(position: number, marker: string, name: string): BookChapter {
  return { id: `chapter-${position}`, position, marker, name, heading: name, part: null, finishedAt: null, recap: null }
}

export function bookDetail(overrides: Partial<BookDetail> = {}): BookDetail {
  return {
    ...shelfBook(),
    chapters: [chapter(1, 'Pro', 'the prologue'), chapter(2, '1', 'chapter 1'), chapter(3, '2', 'chapter 2')],
    ...overrides,
  }
}

export function bookFile(name = 'duchess.epub', type = 'application/epub+zip') {
  return new File(['PK fake epub bytes'], name, { type })
}
