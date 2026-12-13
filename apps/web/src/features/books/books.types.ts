import type { VariantProps } from 'class-variance-authority'
import type { BOOK_ADD_ERRORS, GENERATED_COVER_COLOURS } from './books.constants'
import type { bookCoverVariants } from './components/book-cover.variants'

export type GeneratedCoverColour = (typeof GENERATED_COVER_COLOURS)[number]

export type BookAddError = keyof typeof BOOK_ADD_ERRORS

// A circle on the book page: read, the one up next, or not reached yet.
export type ChapterState = 'read' | 'up-next' | 'locked'

export type BookCoverSize = NonNullable<VariantProps<typeof bookCoverVariants>['size']>
