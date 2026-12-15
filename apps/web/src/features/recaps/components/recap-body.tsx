import type { RecapResponse } from '@gist/contracts'
import { Spinner } from '@/components/ui/spinner'
import { RecapFailed } from './recap-failed'
import { RecapMessages } from './recap-messages'
import { RecapWriting } from './recap-writing'

// The recap in whatever state it is in: on its way, failed with Try again, or the cast's chat.
export function RecapBody({
  bookId,
  chapterId,
  recap,
  failedToLoad,
}: {
  bookId: string
  chapterId: string
  recap: RecapResponse | undefined
  failedToLoad: boolean
}) {
  if (!recap) {
    if (failedToLoad) return <p className="text-small text-muted-foreground">We couldn't load this recap.</p>
    return <Spinner className="mx-auto mt-6" />
  }

  if (recap.status === 'failed') return <RecapFailed bookId={bookId} chapterId={chapterId} />
  if (recap.status !== 'ready') return <RecapWriting />
  return <RecapMessages cast={recap.cast} messages={recap.messages} />
}
