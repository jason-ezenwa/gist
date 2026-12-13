import type { BookChapter } from '@gist/contracts'
import { chapterStates } from '../../books.utils'
import { ChapterCircle } from './chapter-circle'

// Chapter circles: a row that scrolls on phones and wraps on larger screens.
export function ChapterScrubber({ chapters }: { chapters: BookChapter[] }) {
  const states = chapterStates(chapters)

  return (
    <ol aria-label="Chapters" className="-mx-6 flex gap-3 overflow-x-auto px-6 py-2 md:mx-0 md:flex-wrap md:px-0">
      {chapters.map((chapter, index) => (
        <ChapterCircle key={chapter.id} chapter={chapter} state={states[index]} />
      ))}
    </ol>
  )
}
