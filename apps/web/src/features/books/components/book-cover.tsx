import { cn } from '@/lib/utils'
import type { BookCoverSize } from '../books.types'
import { bookCoverVariants } from './book-cover.variants'
import { GeneratedCover } from './generated-cover'

// The book's stored cover, or a generated one when it has none.
export function BookCover({
  title,
  coverUrl,
  size,
  className,
}: {
  title: string
  coverUrl: string | null
  size: BookCoverSize
  className?: string
}) {
  if (!coverUrl) return <GeneratedCover title={title} size={size} className={className} />

  return <img src={coverUrl} alt={`Cover of ${title}`} className={cn(bookCoverVariants({ size }), 'block object-cover', className)} />
}
