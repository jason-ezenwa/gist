import type { ShelfBook } from '@gist/contracts'
import { ShelfBookCard } from './shelf-book-card'

// Every book after Reading now.
export function ShelfGrid({ books }: { books: ShelfBook[] }) {
  return (
    <section aria-labelledby="on-your-shelf" className="flex flex-col gap-4">
      <h2 id="on-your-shelf" className="text-subtitle">
        On your shelf
      </h2>
      <ul className="grid grid-cols-3 gap-4 sm:grid-cols-4 lg:grid-cols-6 lg:gap-x-6 lg:gap-y-8">
        {books.map((book) => (
          <ShelfBookCard key={book.id} book={book} />
        ))}
      </ul>
    </section>
  )
}
