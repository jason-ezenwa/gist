import type { BookDetail } from '@gist/contracts'
import { useState } from 'react'
import { FinishChapterButton } from '@/features/recaps/components/finish-chapter-button'
import { RecapPreviewCard } from '@/features/recaps/components/recap-preview-card'
import { BookProgress } from '../../components/book-progress'
import { ChapterScrubber } from './chapter-scrubber'

// The page shows the latest finished chapter's recap, unless the reader picked another.
export function BookBody({ book }: { book: BookDetail }) {
  const [pickedId, setPickedId] = useState<string | null>(null)
  const finished = book.chapters.filter((chapter) => chapter.finishedAt)
  const selected = finished.find((chapter) => chapter.id === pickedId) ?? finished.at(-1) ?? null

  return (
    <div className="flex flex-1 justify-center px-6 pt-4 pb-8 md:pt-12">
      <div className="flex w-full max-w-180 flex-col gap-6">
        <div className="flex flex-col gap-4">
          <ChapterScrubber chapters={book.chapters} selectedId={selected?.id ?? null} onSelect={setPickedId} />
          <BookProgress finishedCount={book.finishedCount} chapterCount={book.chapterCount} />
        </div>
        {selected ? <RecapPreviewCard bookId={book.id} chapter={selected} /> : null}
        <FinishChapterButton bookId={book.id} nextChapter={book.nextChapter} className="w-full md:w-auto md:self-start" />
      </div>
    </div>
  )
}
