import { useParams } from 'react-router'
import { PageHeader } from '@/components/app-frame/page-header'
import { SessionAside, SessionBody, SessionFrame } from '@/components/session/session-layout'
import { SHELF_CRUMB } from '@/features/books/book/book.constants'
import { ChapterPageFallback } from '@/features/recaps/components/chapter-page-fallback'
import { RecapPanel } from '@/features/recaps/components/recap-panel'
import { useChapter } from '@/features/recaps/hooks/use-chapter'
import { chapterDisplayName } from '@/features/recaps/recaps.utils'
import { ChatCentre } from '@/features/recaps/components/chat-centre'
import { useMediaQuery } from '@/hooks/use-media-query'
import { WIDE_SCREEN_QUERY } from '@/hooks/use-media-query.constants'
import { bookPath } from '@/lib/auth/auth.constants'

// A chapter's chat. On wide screens its recap sits on the right.
export function ChapterChatPage() {
  const { bookId = '', chapterId = '' } = useParams()
  const { book, chapter, error, missing } = useChapter(bookId, chapterId)
  const wide = useMediaQuery(WIDE_SCREEN_QUERY)

  if (!book || !chapter) return <ChapterPageFallback title="Chat" error={error} missing={missing} />

  const bookCrumb = { label: book.title, to: bookPath(book.id) }
  const name = chapterDisplayName(chapter.name)

  return (
    <SessionFrame>
      <PageHeader title={name} crumbs={[SHELF_CRUMB, bookCrumb]} back={bookCrumb} />
      <SessionBody>
        <ChatCentre bookId={bookId} chapter={chapter} wide={wide} />
        {wide ? (
          <SessionAside aria-label={`${name} recap`}>
            <RecapPanel bookId={bookId} chapter={chapter} />
          </SessionAside>
        ) : null}
      </SessionBody>
    </SessionFrame>
  )
}
