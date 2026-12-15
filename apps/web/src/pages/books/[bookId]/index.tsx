import { Link, useParams } from 'react-router'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { BookBody } from '@/features/books/book/components/book-body'
import { BookHeader } from '@/features/books/book/components/book-header'
import { useBook } from '@/features/books/hooks/use-books'
import { ApiError } from '@/lib/api/api-fetch'
import { PATHS } from '@/lib/auth/auth.constants'

// One book: its chapters as circles, how far the reader is, the selected chapter's recap and the next chapter to finish.
export function BookPage() {
  const { bookId = '' } = useParams()
  const { data: book, error } = useBook(bookId)

  if (book) {
    return (
      <>
        <BookHeader book={book} />
        <BookBody book={book} />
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
