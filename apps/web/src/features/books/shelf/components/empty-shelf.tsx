import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { PATHS } from '@/lib/auth/auth.constants'

// Three empty book outlines, fanned out.
const OUTLINES = ['-rotate-6 translate-y-1.5', '', 'rotate-6 translate-y-1.5']

export function EmptyShelf() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-6 px-6 pb-12 text-center">
      <div aria-hidden="true" className="flex gap-2">
        {OUTLINES.map((tilt, index) => (
          <span
            key={index}
            className={cn('h-24 w-16 rounded-tag border-[1.5px] border-dashed border-border-dashed bg-card', tilt)}
          />
        ))}
      </div>
      <p className="text-control-lg">Your shelf is empty</p>
      <Button asChild variant="primary" size="xl" className="px-6">
        <Link to={PATHS.addBook}>Add a book</Link>
      </Button>
    </div>
  )
}
