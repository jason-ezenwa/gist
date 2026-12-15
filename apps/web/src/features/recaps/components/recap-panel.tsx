import type { BookChapter } from '@gist/contracts'
import { useRecap } from '../hooks/use-recaps'
import { recapTitle } from '../recaps.utils'
import { CastAvatars } from './cast-avatar'
import { RecapBody } from './recap-body'

// The chapter's recap in a column beside its chat on wide screens.
export function RecapPanel({ bookId, chapter }: { bookId: string; chapter: BookChapter }) {
  const recap = useRecap(bookId, chapter.id)
  const cast = recap.data?.status === 'ready' ? recap.data.cast : undefined

  return (
    <>
      <div className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-border-soft px-4">
        <h2 className="truncate text-ui-strong">{recapTitle(chapter)}</h2>
        {cast ? <CastAvatars cast={cast} /> : null}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-6">
        <RecapBody bookId={bookId} chapterId={chapter.id} recap={recap.data} failedToLoad={recap.isError} />
      </div>
    </>
  )
}
