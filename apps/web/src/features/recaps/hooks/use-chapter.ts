import { useBook } from '@/features/books/hooks/use-books'

// A chapter of a book on the shelf, with the book. `missing`: the book or chapter doesn't exist.
export function useChapter(bookId: string, chapterId: string) {
  const query = useBook(bookId)
  const chapter = query.data?.chapters.find((candidate) => candidate.id === chapterId)

  return { book: query.data, chapter, error: query.error, missing: Boolean(query.data) && !chapter }
}
