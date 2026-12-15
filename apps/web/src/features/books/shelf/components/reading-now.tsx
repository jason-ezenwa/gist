import type { ShelfBook } from '@gist/contracts'
import { ChatCircleIcon } from '@phosphor-icons/react/dist/csr/ChatCircle'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { FinishChapterButton } from '@/features/recaps/components/finish-chapter-button'
import { bookPath } from '@/lib/auth/auth.constants'
import { BookCover } from '../../components/book-cover'
import { BookProgress } from '../../components/book-progress'

// The book being read, with its next chapter to finish. The whole-book chat comes later.
export function ReadingNow({ book }: { book: ShelfBook }) {
  return (
    <section aria-label="Reading now" className="flex flex-col items-center gap-5 md:flex-row md:gap-10">
      <Link to={bookPath(book.id)} aria-label={`Open ${book.title}`} className="flex rounded-md">
        <BookCover title={book.title} coverUrl={book.coverUrl} size="hero" />
      </Link>
      <div className="flex w-full flex-col items-center gap-3 md:w-70 md:items-start md:gap-4">
        <h2 className="text-center text-book-title wrap-break-word md:text-left">{book.title}</h2>
        <BookProgress finishedCount={book.finishedCount} chapterCount={book.chapterCount} size="thin" className="w-30 md:w-40" />
        <div className="mt-2 flex w-full gap-2">
          <FinishChapterButton bookId={book.id} nextChapter={book.nextChapter} className="flex-1" />
          <Button size="icon-xl" aria-label="Chat about this book" disabled>
            <ChatCircleIcon aria-hidden="true" />
          </Button>
        </div>
      </div>
    </section>
  )
}
