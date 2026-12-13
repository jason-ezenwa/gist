import type { BookChapter } from '@gist/contracts'
import { cva } from 'class-variance-authority'
import type { ChapterState } from '../../books.types'
import { STATE_LABELS } from '../book.constants'

const circleVariants = cva('flex size-11 shrink-0 items-center justify-center rounded-full text-chapter-marker', {
  variants: {
    state: {
      read: 'bg-secondary text-foreground',
      'up-next': 'bg-brand text-brand-foreground',
      locked: 'border border-border-strong text-muted-foreground',
    } satisfies Record<ChapterState, string>,
  },
})

// One chapter in the book page's row of circles, showing its marker.
export function ChapterCircle({ chapter, state }: { chapter: Pick<BookChapter, 'marker' | 'name'>; state: ChapterState }) {
  const name = chapter.name.charAt(0).toUpperCase() + chapter.name.slice(1)

  return (
    <li aria-label={`${name}, ${STATE_LABELS[state]}`} data-state={state} className={circleVariants({ state })}>
      <span aria-hidden="true">{chapter.marker}</span>
    </li>
  )
}
