import { Link, useParams } from 'react-router'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { BookHeader } from '@/features/books/book/components/book-header'
import { BookProgress } from '@/features/books/components/book-progress'
import { ChapterScrubber } from '@/features/books/book/components/chapter-scrubber'
import { FinishedButton } from '@/features/books/components/finished-button'
import { useBook } from '@/features/books/hooks/use-books'
import { ApiError } from '@/lib/api/api-fetch'
import { PATHS } from '@/lib/auth/auth.constants'

// One book: its chapters as circles, how far the reader is, and the next chapter to finish.
export function BookPage() {
  const { bookId = '' } = useParams()
  const { data: book, error } = useBook(bookId)

  if (book) {
    return (
      <>
        <BookHeader book={book} />
        <div className="flex flex-1 justify-center px-6 pt-4 pb-8 md:pt-12">
          <div className="flex w-full max-w-180 flex-col gap-6">
            <div className="flex flex-col gap-1">
              <h2 className="text-title wrap-break-word">{book.title}</h2>
              <p className="text-reading text-muted-foreground">{book.author}</p>
            </div>
            <div className="flex flex-col gap-4">
              <ChapterScrubber chapters={book.chapters} />
              <BookProgress finishedCount={book.finishedCount} chapterCount={book.chapterCount} />
            </div>
            <FinishedButton nextChapter={book.nextChapter} className="w-full md:w-auto md:self-start" />
          </div>
        </div>
      </>
    )
  }

  if (error) {
    const missing = error instanceof ApiError && error.status === 404

    return (
      <>
        <BookHeader />
        <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
          <p className="text-ui text-muted-foreground">{missing ? "We couldn't find this book." : "We couldn't load this book."}</p>
          <Button asChild>
            <Link to={PATHS.home}>Back to your shelf</Link>
          </Button>
        </div>
      </>
    )
  }

  return (
    <>
      <BookHeader />
      <div className="flex flex-1 items-center justify-center">
        <Spinner />
      </div>
    </>
  )
}
