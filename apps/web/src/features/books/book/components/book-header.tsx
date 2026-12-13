import { PageHeader } from '@/components/app-frame/page-header'
import { SHELF_CRUMB } from '../book.constants'
import { BookMenu } from './book-menu'

export function BookHeader({ book }: { book?: { id: string; title: string } }) {
  return (
    <PageHeader
      title={book?.title ?? 'Book'}
      crumbs={[SHELF_CRUMB]}
      back={SHELF_CRUMB}
      actions={book ? <BookMenu bookId={book.id} title={book.title} /> : null}
    />
  )
}
