import type { ChapterLabel } from '@gist/contracts'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { ApiError } from '@/lib/api/api-fetch'
import { chapterRecapPath } from '@/lib/auth/auth.constants'
import { cn } from '@/lib/utils'
import { useFinishChapter } from '../hooks/use-recaps'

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
  const finish = useFinishChapter(bookId)

  if (!nextChapter) return null

  function finishNext(label: ChapterLabel) {
    finish.mutate(label, {
      onSuccess: ({ chapter }) => navigate(chapterRecapPath(bookId, chapter.id)),
      onError: (error) =>
        toast.error(
          error instanceof ApiError && error.code === 'chapter-not-next'
            ? 'That chapter was already finished.'
            : "We couldn't finish this chapter. Try again.",
        ),
    })
  }

  return (
    <Button variant="primary" size="xl" loading={finish.isPending} className={cn('min-w-0', className)} onClick={() => finishNext(nextChapter)}>
      <span className="truncate">I’ve finished {nextChapter.name}</span>
    </Button>
  )
}
