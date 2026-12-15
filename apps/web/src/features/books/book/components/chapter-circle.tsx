import type { BookChapter } from '@gist/contracts'
import { cva } from 'class-variance-authority'
import type { ChapterState } from '../../books.types'
import { STATE_LABELS } from '../book.constants'

// selected: the read chapter whose recap the book page shows, ringed in ink.
const circleVariants = cva(
  'flex size-11 shrink-0 items-center justify-center rounded-full text-chapter-marker outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
  {
    variants: {
      state: {
        read: 'bg-secondary text-foreground',
        'up-next': 'bg-brand text-brand-foreground',
        locked: 'border border-border-strong text-muted-foreground',
      } satisfies Record<ChapterState, string>,
      selected: {
        true: 'ring-2 ring-foreground ring-offset-2 ring-offset-background',
        false: '',
      },
    },
    defaultVariants: { selected: false },
  },
)

// One chapter in the book page's row of circles, showing its marker. A read chapter with
// `onSelect` is a button that shows its recap.
export function ChapterCircle({
  chapter,
  state,
  selected = false,
  onSelect,
}: {
  chapter: Pick<BookChapter, 'marker' | 'name'>
  state: ChapterState
  selected?: boolean
  onSelect?: () => void
}) {
  const name = chapter.name.charAt(0).toUpperCase() + chapter.name.slice(1)
  const label = `${name}, ${STATE_LABELS[state]}`

  if (onSelect && state === 'read') {
    return (
      <li className="flex">
        <button type="button" aria-label={label} aria-pressed={selected} data-state={state} className={circleVariants({ state, selected })} onClick={onSelect}>
          <span aria-hidden="true">{chapter.marker}</span>
        </button>
      </li>
    )
  }

  return (
    <li aria-label={label} data-state={state} className={circleVariants({ state, selected })}>
      <span aria-hidden="true">{chapter.marker}</span>
    </li>
  )
}
