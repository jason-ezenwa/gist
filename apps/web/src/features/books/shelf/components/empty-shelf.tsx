import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { PATHS } from '@/lib/auth/auth.constants'

export function EmptyShelf() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
      <p className="text-reading text-muted-foreground">Your shelf is empty</p>
      <Button asChild variant="primary" size="touch">
        <Link to={PATHS.addBook}>Add a book</Link>
      </Button>
    </div>
  )
}
