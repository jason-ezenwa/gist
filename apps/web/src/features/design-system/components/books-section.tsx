import { CheckCircleIcon } from '@phosphor-icons/react/dist/csr/CheckCircle'
import { Card } from '@/components/ui/card'
import { ChapterCircle } from '@/features/books/book/components/chapter-circle'
import { GeneratedCover } from '@/features/books/components/generated-cover'
import { RecapMessages } from '@/features/recaps/components/recap-messages'
import { GENERATED_TITLES, SPECIMEN_CAST, SPECIMEN_RECAP } from '../design-system.constants'
import { Section, Specimen } from './section.tsx'

export function BooksSection() {
  return (
    <Section title="Books" description="Covers at each size, the generated cover's colours, chapter circles, the book row card and a recap.">
      <div className="flex flex-col gap-6">
        <Specimen label='Generated cover sizes: size="hero" (Reading now), "shelf" (a grid cell), "preview" (Add book, initials)'>
          <div className="flex flex-wrap items-end gap-6">
            <GeneratedCover title="Small Fires" size="hero" />
            <div className="w-28">
              <GeneratedCover title="Small Fires" size="shelf" />
            </div>
            <GeneratedCover title="Small Fires" size="preview" />
          </div>
        </Specimen>
        <Specimen label="Generated colours: picked from a hash of the title, so a book keeps its colour">
          <div className="grid grid-cols-3 gap-4 sm:grid-cols-6">
            {GENERATED_TITLES.map((title) => (
              <GeneratedCover key={title} title={title} size="shelf" />
            ))}
          </div>
        </Specimen>
        <Specimen label="Chapter circles: read, read and selected (a button when it can be picked), up next, locked">
          <ol className="flex gap-3">
            <ChapterCircle chapter={{ marker: 'Pro', name: 'the prologue' }} state="read" />
            <ChapterCircle chapter={{ marker: '1', name: 'chapter 1' }} state="read" selected onSelect={() => {}} />
            <ChapterCircle chapter={{ marker: '2', name: 'chapter 2' }} state="up-next" />
            <ChapterCircle chapter={{ marker: '3', name: 'chapter 3' }} state="locked" />
          </ol>
        </Specimen>
        <Specimen label="Recap: the cast's group chat, with a deleted and a left line">
          <div className="max-w-md">
            <RecapMessages cast={SPECIMEN_CAST} messages={SPECIMEN_RECAP} />
          </div>
        </Specimen>
        <Specimen label='Card variant="row": a thumbnail, its text and an end mark, as in the Add book preview'>
          <Card variant="row" className="max-w-md">
            <span className="flex">
              <GeneratedCover title="The Duchess Affair" size="preview" />
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <p className="text-control-lg">The Duchess Affair</p>
              <span className="text-small text-muted-foreground">Prologue · Chapters 1–18 · Epilogue</span>
            </div>
            <CheckCircleIcon weight="fill" aria-hidden="true" className="size-6 shrink-0 text-foreground" />
          </Card>
        </Specimen>
      </div>
    </Section>
  )
}
