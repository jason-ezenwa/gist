import type { BookChapter } from '@gist/contracts'
import { useRecap } from '../hooks/use-recaps'
import { JoinChatButton } from './join-chat-button'
import { RecapBody } from './recap-body'

// Before the reader joins: Join the chat, under the recap on phones and on its own beside it on wide screens.
export function JoinPrompt({ bookId, chapter, wide }: { bookId: string; chapter: BookChapter; wide: boolean }) {
  const recap = useRecap(bookId, chapter.id)
  const ready = recap.data?.status === 'ready'

  if (wide) {
    return (
      <div className="flex flex-1 items-center justify-center px-6">
        <JoinChatButton bookId={bookId} chapterId={chapter.id} ready={ready} />
      </div>
    )
  }

  return (
    <div className="flex min-w-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto px-6 pt-2 pb-6">
        <RecapBody bookId={bookId} chapterId={chapter.id} recap={recap.data} failedToLoad={recap.isError} />
      </div>
      <div className="border-t border-border px-6 pt-3 pb-4">
        <JoinChatButton bookId={bookId} chapterId={chapter.id} ready={ready} className="w-full" />
      </div>
    </div>
  )
}
