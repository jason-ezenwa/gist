import { cva } from 'class-variance-authority'
import { getInitials } from '@/lib/get-initials'
import { cn } from '@/lib/utils'
import { paddingBySize } from '../books.constants'
import type { BookCoverSize, GeneratedCoverColour } from '../books.types'
import { generatedCoverColour } from '../books.utils'
import { bookCoverVariants } from './book-cover.variants'

const groundVariants = cva('', {
  variants: {
    colour: {
      peach: 'bg-cover-peach',
      sage: 'bg-cover-sage',
      sky: 'bg-cover-sky',
      butter: 'bg-cover-butter',
      lilac: 'bg-cover-lilac',
    } satisfies Record<GeneratedCoverColour, string>,
  },
})

const markVariants = cva('absolute -right-[22%] -bottom-[14%] aspect-square rounded-full', {
  variants: {
    colour: {
      peach: 'bg-cover-peach-mark',
      sage: 'bg-cover-sage-mark',
      sky: 'bg-cover-sky-mark',
      butter: 'bg-cover-butter-mark',
      lilac: 'bg-cover-lilac-mark',
    } satisfies Record<GeneratedCoverColour, string>,
    size: {
      preview: 'w-[90%]',
      shelf: 'w-[78%]',
      hero: 'w-[78%]',
    } satisfies Record<BookCoverSize, string>,
  },
})

// A cover for a book without one, coloured from its title. Small sizes show initials.
export function GeneratedCover({ title, size, className }: { title: string; size: BookCoverSize; className?: string }) {
  const colour = generatedCoverColour(title)

  return (
    <div
      role="img"
      aria-label={`${title}, generated cover`}
      data-colour={colour}
      className={cn(bookCoverVariants({ size }), groundVariants({ colour }), 'relative flex flex-col overflow-hidden', paddingBySize[size], className)}
    >
      <span aria-hidden="true" className={markVariants({ colour, size })} />
      <span aria-hidden="true" className="absolute right-[14%] bottom-[18%] aspect-square w-[14%] rounded-full bg-card" />
      <span aria-hidden="true" className={cn('relative text-foreground', size === 'preview' ? 'text-cover-initials' : 'line-clamp-5 text-cover-title wrap-break-word hyphens-auto')}>
        {size === 'preview' ? getInitials(title) : title}
      </span>
    </div>
  )
}
