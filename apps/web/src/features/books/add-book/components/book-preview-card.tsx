import type { BookPreview } from '@gist/contracts'
import { CheckCircleIcon } from '@phosphor-icons/react/dist/csr/CheckCircle'
import { Card } from '@/components/ui/card'
import { chapterRun } from '../../books.utils'
import { BookCover } from '../../components/book-cover'

// The book as the server read it, so the reader can check the chapters before adding it.
export function BookPreviewCard({ book }: { book: BookPreview }) {
  return (
    <Card variant="row" aria-label="Book preview">
      {/* Wrapped, so the card's own rules for a leading image leave the cover alone. */}
      <span className="flex">
        <BookCover title={book.title} coverUrl={book.coverUrl} size="preview" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <p className="text-book-heading wrap-break-word">{book.title}</p>
        <span className="text-small text-muted-foreground">{chapterRun(book.chapters)}</span>
      </div>
      <CheckCircleIcon weight="fill" aria-hidden="true" className="size-6 shrink-0 text-foreground" />
    </Card>
  )
}
