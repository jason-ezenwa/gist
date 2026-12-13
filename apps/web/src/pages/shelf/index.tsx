import { Spinner } from '@/components/ui/spinner'
import { EmptyShelf } from '@/features/books/shelf/components/empty-shelf'
import { ReadingNow } from '@/features/books/shelf/components/reading-now'
import { ShelfGrid } from '@/features/books/shelf/components/shelf-grid'
import { ShelfHeader } from '@/features/books/shelf/components/shelf-header'
import { useShelf } from '@/features/books/hooks/use-books'

// The Shelf: the book being read now, then the rest of the reader's books.
export function ShelfPage() {
  const { data: books, isPending, isError } = useShelf()
  const [readingNow, ...rest] = books ?? []

  return (
    <>
      <ShelfHeader />
      <div className="flex flex-1 justify-center px-6 pt-4 pb-12 md:px-12 md:pt-8">
        <div className="flex w-full max-w-260 flex-col gap-10 md:gap-12">
          {isPending ? <Spinner className="mx-auto mt-6" /> : null}
          {isError ? <p className="text-center text-small text-muted-foreground">We couldn't load your shelf.</p> : null}
          {books && !readingNow ? <EmptyShelf /> : null}
          {readingNow ? <ReadingNow book={readingNow} /> : null}
          {rest.length > 0 ? <ShelfGrid books={rest} /> : null}
        </div>
      </div>
    </>
  )
}
