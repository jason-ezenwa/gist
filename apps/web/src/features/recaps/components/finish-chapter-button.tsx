import { CHAPTER_LIMITS, type ChapterLabel, type MonthlyChapterLimitError } from '@gist/contracts'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { formatResetDate } from '@/features/sessions/session-format'
import { ApiError } from '@/lib/api/api-fetch'
import { chapterRecapPath } from '@/lib/auth/auth.constants'
import { cn } from '@/lib/utils'
import { useFinishChapter } from '../hooks/use-recaps'

function finishError(error: unknown): string {
  if (!(error instanceof ApiError)) return "We couldn't finish this chapter. Try again."

  if (error.code === 'chapter-not-next') return 'That chapter was already finished.'

  if (error.code === 'monthly-chapter-limit') {
    const body: Partial<Record<keyof MonthlyChapterLimitError, unknown>> = error.body ?? {}
    const limit = typeof body.limit === 'number' ? body.limit : CHAPTER_LIMITS.finishedPerMonth
    const resetsAt = typeof body.resetsAt === 'string' ? ` More on ${formatResetDate(body.resetsAt)}.` : ''
    return `You've finished all ${limit} chapters for this month.${resetsAt}`
  }

  return "We couldn't finish this chapter. Try again."
}

// "I’ve finished chapter 7": finishes the book's next chapter, then opens its recap while it is written.
export function FinishChapterButton({
  bookId,
  nextChapter,
  className,
}: {
  bookId: string
  nextChapter: ChapterLabel | null
  className?: string
}) {
  const navigate = useNavigate()
  const finishChapter = useFinishChapter(bookId)

  // Once tapped, the button keeps naming that chapter until its recap opens: the book refetches
  // before the redirect, and would otherwise flip to the following chapter for a moment.
  const label = finishChapter.isIdle || finishChapter.isError ? nextChapter : finishChapter.variables

  if (!label) return null

  function finishNext(label: ChapterLabel) {
    finishChapter.mutate(label, {
      onSuccess: ({ chapter }) => navigate(chapterRecapPath(bookId, chapter.id)),
      onError: (error) => toast.error(finishError(error)),
    })
  }

  return (
    <Button variant="primary" size="xl" loading={finishChapter.isPending || finishChapter.isSuccess} className={cn('min-w-0', className)} onClick={() => finishNext(label)}>
      <span className="truncate">I’ve finished {label.name}</span>
    </Button>
  )
}
