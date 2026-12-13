import type { BookPreview } from '@gist/contracts'
import type { BookAddError } from '../books.types'

// From choosing a file to its preview. `progress` runs 0 to 1 while the file is sent.
export type AddBookStep =
  | { step: 'choose' }
  | { step: 'uploading'; fileName: string; progress: number }
  | { step: 'reading'; fileName: string }
  | { step: 'preview'; book: BookPreview }
  | { step: 'already-on-shelf'; bookId: string }
  | { step: 'error'; error: BookAddError }
