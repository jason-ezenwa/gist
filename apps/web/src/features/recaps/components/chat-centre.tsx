import type { BookChapter } from '@gist/contracts'
import { Spinner } from '@/components/ui/spinner'
import { JoinPrompt } from './join-prompt'
import { useChapterSession } from '@/features/sessions/hooks/use-sessions'
import { openerFor } from '@/features/sessions/session-format'
import { ChapterChat } from '@/features/sessions/chat/components/chapter-chat'

export function ChatCentre({ bookId, chapter, wide }: { bookId: string; chapter: BookChapter; wide: boolean }) {
  const lookup = useChapterSession(bookId, chapter.id)

  if (lookup.data) {
    return (
      <ChapterChat
        key={lookup.data.id}
        session={lookup.data}
        opener={openerFor(chapter.name)}
        placeholder={`Ask about ${chapter.name}`}
      />
    )
  }

  if (lookup.data === null) return <JoinPrompt bookId={bookId} chapter={chapter} wide={wide} />

  if (lookup.isError) {
    return (
      <div className="flex flex-1 items-center justify-center px-6">
        <p className="text-ui text-muted-foreground">We couldn't load this chat.</p>
      </div>
    )
  }

  return (
    <div className="flex flex-1 items-center justify-center">
      <Spinner />
    </div>
  )
}
