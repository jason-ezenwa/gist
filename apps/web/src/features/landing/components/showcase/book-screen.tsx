import { ArrowRightIcon } from '@phosphor-icons/react/dist/csr/ArrowRight'
import { DotsThreeIcon } from '@phosphor-icons/react/dist/csr/DotsThree'
import { BookProgress } from '@/features/books/components/book-progress'
import { ChapterCircle } from '@/features/books/book/components/chapter-circle'
import { DEMO_BOOK } from '../../landing.constants'
import { PhoneAction, PhoneScreen } from './phone-screen'

// The book page, mid-book: chapter circles, the last chapter's recap, and "I’ve finished chapter 7".
export function BookScreen() {
  const { lastRecap } = DEMO_BOOK

  return (
    <PhoneScreen
      title={DEMO_BOOK.title}
      actions={
        <span className="flex size-11 items-center justify-center">
          <DotsThreeIcon weight="bold" className="size-5" />
        </span>
      }
    >
      <div className="flex flex-col gap-6 pt-2">
        <div className="flex flex-col gap-4">
          <ol className="flex gap-3 overflow-hidden px-6 py-2">
            {DEMO_BOOK.chapters.map((chapter) => (
              <ChapterCircle key={chapter.marker} chapter={{ marker: chapter.marker, name: `chapter ${chapter.marker}` }} state={chapter.state} />
            ))}
          </ol>
          <BookProgress finishedCount={DEMO_BOOK.finishedCount} chapterCount={DEMO_BOOK.chapterCount} className="mx-6 w-auto" />
        </div>
        <div className="mx-6 flex flex-col gap-4 rounded-group border border-border bg-card p-6">
          <p className="text-control-lg">{lastRecap.heading}</p>
          <div className="flex flex-col gap-2 text-reading">
            {lastRecap.lines.map((line) => (
              <p key={line.speaker}>
                <span className="text-reading-strong">{line.speaker}:</span> {line.text}
              </p>
            ))}
            <p>
              <span className="text-reading-strong">{lastRecap.closing.speaker}:</span> {lastRecap.closing.before}
              <mark className="bg-brand px-1 text-brand-foreground">{lastRecap.closing.highlight}</mark>
              {lastRecap.closing.after}
            </p>
          </div>
          <span className="flex items-center gap-2 text-reading-strong">
            Open the chat <ArrowRightIcon className="size-4.5" />
          </span>
        </div>
        <div className="px-6">
          <PhoneAction>{`I’ve finished chapter ${DEMO_BOOK.nextChapter}`}</PhoneAction>
        </div>
      </div>
    </PhoneScreen>
  )
}
