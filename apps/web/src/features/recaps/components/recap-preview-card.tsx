import type { BookChapter } from '@gist/contracts'
import { ArrowRightIcon } from '@phosphor-icons/react/dist/csr/ArrowRight'
import { Link } from 'react-router'
import { chapterRecapPath } from '@/lib/auth/auth.constants'
import { recapTitle } from '../recaps.utils'

function PreviewLines({ chapter }: { chapter: BookChapter }) {
  const recap = chapter.recap

  if (recap?.status === 'failed') return <p className="text-reading text-muted-foreground">We couldn't write this recap</p>
  if (recap?.status !== 'ready') return <p className="text-reading text-muted-foreground">Your recap is on its way</p>

  return (
    <div className="flex flex-col gap-2 text-reading">
      {recap.preview.map((line, index) => (
        // Preview lines never change once the recap is ready.
        <p key={index}>
          <span className="text-reading-strong">{line.from}:</span> {line.text}
        </p>
      ))}
    </div>
  )
}

// The selected finished chapter's best recap lines, leading to the full recap and its chat.
export function RecapPreviewCard({ bookId, chapter }: { bookId: string; chapter: BookChapter }) {
  const failed = chapter.recap?.status === 'failed'

  return (
    <Link
      to={chapterRecapPath(bookId, chapter.id)}
      className="flex flex-col gap-4 rounded-group border border-border bg-card p-6 text-foreground outline-none hover:border-border-strong focus-visible:outline-2 focus-visible:outline-ring"
    >
      <p className="text-control-lg">{recapTitle(chapter)}</p>
      <PreviewLines chapter={chapter} />
      <span className="flex items-center gap-2 text-reading-strong">
        {failed ? 'Try again' : 'Open the chat'} <ArrowRightIcon aria-hidden="true" className="size-4.5" />
      </span>
    </Link>
  )
}
