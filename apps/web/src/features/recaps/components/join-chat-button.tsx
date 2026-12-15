import { SESSION_LIMITS, type MonthlySessionLimitError } from '@gist/contracts'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { useJoinChapterChat } from '@/features/sessions/hooks/use-sessions'
import { formatResetDate } from '@/features/sessions/session-format'
import { ApiError } from '@/lib/api/api-fetch'
import { chapterChatPath } from '@/lib/auth/auth.constants'
import { cn } from '@/lib/utils'

function joinError(error: unknown): string {
  if (error instanceof ApiError && error.code === 'monthly-session-limit') {
    const body: Partial<Record<keyof MonthlySessionLimitError, unknown>> = error.body ?? {}
    const limit = typeof body.limit === 'number' ? body.limit : SESSION_LIMITS.sessionsPerMonth
    const resetsAt = typeof body.resetsAt === 'string' ? ` More on ${formatResetDate(body.resetsAt)}.` : ''
    return `You've used all ${limit} chats this month.${resetsAt}`
  }

  return "We couldn't open the chat. Try again."
}

// Opens the chapter's chat, creating it the first time. Only once the recap is ready.
export function JoinChatButton({
  bookId,
  chapterId,
  ready,
  className,
}: {
  bookId: string
  chapterId: string
  ready: boolean
  className?: string
}) {
  const navigate = useNavigate()
  const join = useJoinChapterChat(bookId, chapterId)

  function open() {
    join.mutate(undefined, {
      onSuccess: () => navigate(chapterChatPath(bookId, chapterId)),
      onError: (error) => toast.error(joinError(error)),
    })
  }

  return (
    <Button variant="primary" size="xl" disabled={!ready} loading={join.isPending} className={cn('min-w-0', className)} onClick={open}>
      Join the chat
    </Button>
  )
}
