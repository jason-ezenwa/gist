import type { SessionSummary } from '@gist/contracts'
import { Link } from 'react-router'
import { BookCover } from '@/features/books/components/book-cover'
import { bookPath, chapterChatPath } from '@/lib/auth/auth.constants'
import { chapterMarkerLabel } from '../../session-format'

// One chat in the Chats tab: the book's cover and title, the chapter, and the last message.
export function ChatRow({ session }: { session: SessionSummary }) {
  const { book, chapter } = session

  return (
    <li className="border-b border-border-soft">
      <Link
        to={chapter ? chapterChatPath(book.id, chapter.id) : bookPath(book.id)}
        className="flex items-center gap-4 py-4 outline-none hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
      >
        <BookCover title={book.title} coverUrl={book.coverUrl} size="preview" />
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="flex items-baseline gap-3">
            <span className="min-w-0 flex-1 truncate text-control-lg">{book.title}</span>
            {chapter ? <span className="shrink-0 text-small text-muted-foreground">{chapterMarkerLabel(chapter.marker)}</span> : null}
          </span>
          {session.lastMessage ? <span className="truncate text-ui text-muted-foreground">{session.lastMessage.text}</span> : null}
        </span>
      </Link>
    </li>
  )
}
