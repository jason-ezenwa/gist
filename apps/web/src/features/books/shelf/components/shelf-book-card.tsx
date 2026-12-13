import type { ShelfBook } from '@gist/contracts'
import { Link } from 'react-router'
import { bookPath } from '@/lib/auth/auth.constants'
import { BookCover } from '../../components/book-cover'
import { BookProgress } from '../../components/book-progress'

export function ShelfBookCard({ book }: { book: ShelfBook }) {
  return (
    <li>
      <Link to={bookPath(book.id)} className="flex flex-col gap-2.5 rounded-tag text-foreground">
        <BookCover title={book.title} coverUrl={book.coverUrl} size="shelf" />
        <span className="truncate text-book-name">{book.title}</span>
        <BookProgress finishedCount={book.finishedCount} chapterCount={book.chapterCount} size="thin" />
      </Link>
    </li>
  )
}
