import { BookOpenIcon } from '@phosphor-icons/react/dist/csr/BookOpen'
import { cn } from '@/lib/utils'

// Phosphor's open book in its Fill weight, the strongest at 18px.
export function Mark({ className }: { className?: string }) {
  return (
    <BookOpenIcon
      weight="fill"
      aria-hidden="true"
      className={cn('size-[18px] shrink-0 text-primary', className)}
    />
  )
}
