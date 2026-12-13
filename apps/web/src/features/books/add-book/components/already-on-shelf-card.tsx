import { BooksIcon } from '@phosphor-icons/react/dist/csr/Books'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { bookPath } from '@/lib/auth/auth.constants'

// The same file is already on the shelf, so nothing was read again.
export function AlreadyOnShelfCard({ bookId, onAnother }: { bookId: string; onAnother: () => void }) {
  return (
    <div className="flex flex-col gap-4">
      <Card variant="row" role="status">
        <BooksIcon aria-hidden="true" className="size-6 shrink-0 text-foreground" />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p className="text-control-lg">Already on your shelf</p>
          <Link to={bookPath(bookId)} className="text-small text-muted-foreground underline underline-offset-3 hover:text-foreground">
            Open the book
          </Link>
        </div>
      </Card>
      <Button size="touch" className="self-start" onClick={onAnother}>
        Add another book
      </Button>
    </div>
  )
}
