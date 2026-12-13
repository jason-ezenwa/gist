import type { ChapterState } from '@/features/books/books.types'

export const LANDING_COPY = {
  headline: 'Your book club,',
  headlineHighlight: 'in your pocket.',
  lede: 'Finish a chapter, get a recap from the cast, then talk it through. No spoilers.',
  recapsHeading: 'Recaps written by the cast.',
  closingHeading: 'What are you reading?',
  closingAction: 'Add your first book',
} as const

export const HERO_STICKERS = { surprise: 'she did WHAT?', spoilers: 'no spoilers past ch. 7' } as const

// The book page in the hero's phone.
export const DEMO_BOOK = {
  title: 'The Duchess Affair',
  chapters: [
    { marker: '4', state: 'read' },
    { marker: '5', state: 'read' },
    { marker: '6', state: 'read' },
    { marker: '7', state: 'up-next' },
    { marker: '8', state: 'locked' },
    { marker: '9', state: 'locked' },
    { marker: '10', state: 'locked' },
  ] satisfies { marker: string; state: ChapterState }[],
  finishedCount: 6,
  chapterCount: 24,
  lastRecap: {
    heading: '6 · A Most Improper Waltz',
    lines: [
      { speaker: 'Margaret', text: 'it was ONE dance' },
      { speaker: 'Celia', text: 'with the wrong brother. in front of everyone.' },
    ],
    // The last line puts its one word on lime.
    closing: { speaker: 'The Dowager', before: 'I have ', highlight: 'never', after: ' been so delighted' },
  },
  nextChapter: 7,
} as const

export type DemoCastMember = 'margaret' | 'celia' | 'dowager'

export const DEMO_CAST: Record<DemoCastMember, { name: string; initial: string }> = {
  margaret: { name: 'Margaret', initial: 'M' },
  celia: { name: 'Celia', initial: 'C' },
  dowager: { name: 'The Dowager', initial: 'D' },
}

// The recap in the second phone: the cast's group chat for chapter 7.
export const DEMO_RECAP = {
  heading: '7 · Letters, Unsent',
  messages: [
    { kind: 'message', from: 'margaret', text: 'writing ashby a letter. purely to tell him how much i despise him' },
    { kind: 'message', from: 'margaret', text: 'it is four pages' },
    { kind: 'event', icon: 'fire', text: 'Margaret deleted 2 messages' },
    { kind: 'message', from: 'celia', text: 'morning! found something on your desk' },
    { kind: 'message', from: 'margaret', text: 'found WHAT' },
    { kind: 'message', from: 'dowager', text: 'why does the study smell of smoke' },
    { kind: 'event', icon: 'eye', text: 'Celia saved a message' },
  ] satisfies (
    | { kind: 'message'; from: DemoCastMember; text: string }
    | { kind: 'event'; icon: 'fire' | 'eye'; text: string }
  )[],
} as const
