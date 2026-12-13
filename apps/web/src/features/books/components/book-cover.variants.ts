import { cva } from 'class-variance-authority'

// The sizes from the design: the Add book preview, a shelf grid cell, and the Reading now hero.
export const bookCoverVariants = cva('shrink-0 aspect-2/3', {
  variants: {
    size: {
      preview: 'w-11 rounded-xs shadow-cover',
      shelf: 'w-full rounded-tag shadow-cover',
      hero: 'w-38 rounded-md shadow-cover-lg md:w-42',
    },
  },
})
