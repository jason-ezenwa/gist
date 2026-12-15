import { useParams } from 'react-router'
import { PageHeader } from '@/components/app-frame/page-header'
import { SessionFrame } from '@/components/session/session-layout'
import { SHELF_CRUMB } from '@/features/books/book/book.constants'
import { CastAvatars } from '@/features/recaps/components/cast-avatar'
import { ChapterPageFallback } from '@/features/recaps/components/chapter-page-fallback'
import { JoinChatButton } from '@/features/recaps/components/join-chat-button'
import { RecapBody } from '@/features/recaps/components/recap-body'
import { useChapter } from '@/features/recaps/hooks/use-chapter'
import { useRecap } from '@/features/recaps/hooks/use-recaps'
import { recapTitle } from '@/features/recaps/recaps.utils'
import { bookPath } from '@/lib/auth/auth.constants'

// A finished chapter's recap, written as the cast's group chat, with the way into the chapter's chat.
export function RecapPage() {
  const { bookId = '', chapterId = '' } = useParams()
  const { book, chapter, error, missing } = useChapter(bookId, chapterId)
  const recap = useRecap(bookId, chapterId)

  if (!book || !chapter) return <ChapterPageFallback title="Recap" error={error} missing={missing} />

  const bookCrumb = { label: book.title, to: bookPath(book.id) }
  const ready = recap.data?.status === 'ready'
  const cast = recap.data?.status === 'ready' ? recap.data.cast : null

  return (
    <SessionFrame>
      <PageHeader
        title={recapTitle(chapter)}
        crumbs={[SHELF_CRUMB, bookCrumb]}
        back={bookCrumb}
        actions={cast ? <CastAvatars cast={cast} /> : null}
      />
      <div className="flex min-h-0 flex-1 justify-center overflow-y-auto px-6 pt-2 pb-6 md:pt-8">
        <div className="w-full max-w-145">
          <RecapBody bookId={bookId} chapterId={chapterId} recap={recap.data} failedToLoad={recap.isError} />
        </div>
      </div>
      <div className="flex justify-center border-t border-border px-6 pt-3 pb-4">
        <JoinChatButton bookId={bookId} chapterId={chapterId} ready={ready} className="w-full max-w-145" />
      </div>
    </SessionFrame>
  )
}
