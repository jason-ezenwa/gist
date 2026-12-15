import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { useSessionList } from '../../hooks/use-sessions'
import { ChatRow } from './chat-row'

// The reader's chapter chats, newest first, for every book or one, a page at a time.
export function ChatList({ bookId }: { bookId: string | null }) {
  const { data, isPending, isError, hasNextPage, fetchNextPage, isFetchingNextPage } = useSessionList(bookId)
  const sessions = data?.pages.flatMap((page) => page.items) ?? []

  if (isPending) return <Spinner className="mx-auto mt-6" />
  if (isError) return <p className="pt-2 text-small text-muted-foreground">We couldn't load your chats.</p>
  if (sessions.length === 0) return <p className="pt-2 text-small text-muted-foreground">No chats yet</p>

  return (
    <div className="flex flex-col gap-4">
      <ul aria-label="Chats">
        {sessions.map((session) => (
          <ChatRow key={session.id} session={session} />
        ))}
      </ul>
      {hasNextPage ? (
        <Button className="self-center" loading={isFetchingNextPage} onClick={() => fetchNextPage()}>
          Show more
        </Button>
      ) : null}
    </div>
  )
}
