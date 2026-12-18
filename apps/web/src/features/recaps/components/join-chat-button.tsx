import { SESSION_LIMITS } from '@gist/contracts'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { useJoinChapterChat } from '@/features/sessions/hooks/use-sessions'
import { monthlyLimitOf } from '@/lib/api/monthly-limit'
import { chapterChatPath } from '@/lib/auth/auth.constants'
import { cn } from '@/lib/utils'

function joinError(error: unknown): string {
  const cap = monthlyLimitOf(error, 'monthly-session-limit', SESSION_LIMITS.sessionsPerMonth)
  if (cap) return `You've used all ${cap.limit} chats this month.${cap.resetsOn}`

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
