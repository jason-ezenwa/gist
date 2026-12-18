import { CHAPTER_LIMITS, type ChapterLabel } from '@gist/contracts'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { ApiError } from '@/lib/api/api-fetch'
import { monthlyLimitOf } from '@/lib/api/monthly-limit'
import { chapterRecapPath } from '@/lib/auth/auth.constants'
import { cn } from '@/lib/utils'
import { useFinishChapter } from '../hooks/use-recaps'

function finishError(error: unknown): string {
  if (error instanceof ApiError && error.code === 'chapter-not-next') return 'That chapter was already finished.'

  const cap = monthlyLimitOf(error, 'monthly-chapter-limit', CHAPTER_LIMITS.finishedPerMonth)
  if (cap) return `You've finished all ${cap.limit} chapters for this month.${cap.resetsOn}`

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
