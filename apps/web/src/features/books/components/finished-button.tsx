import type { ChapterLabel } from '@gist/contracts'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

// "I’ve finished chapter 7". Shown but disabled until recaps arrive.
export function FinishedButton({ nextChapter, className }: { nextChapter: ChapterLabel | null; className?: string }) {
  if (!nextChapter) return null

  return (
    <Button variant="primary" size="xl" disabled className={cn('min-w-0', className)}>
      <span className="truncate">I’ve finished {nextChapter.name}</span>
    </Button>
  )
}
