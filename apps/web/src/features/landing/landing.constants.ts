import type { ChapterState } from '@/features/books/books.types'
import secretOfTheOldClockCover from './assets/covers/the-secret-of-the-old-clock.webp'
import theDelugeCover from './assets/covers/the-deluge.webp'
import withFireAndSwordCover from './assets/covers/with-fire-and-sword.webp'
import pontoiseSnow960 from './assets/pontoise-snow-960.webp'
import pontoiseSnow1600 from './assets/pontoise-snow-1600.webp'
import sainteAdresse960 from './assets/sainte-adresse-960.webp'
import sainteAdresse1600 from './assets/sainte-adresse-1600.webp'

export const LANDING_COPY = {
  headline: 'Your book club,',
  headlineHighlight: 'in your pocket.',
  lede: 'Read along, get recaps from the cast, then talk it through. No spoilers.',
} as const

// The paintings behind the hero, in the order they cross-fade. Both are in the public domain.
export const HERO_PAINTINGS = [
  {
    srcSet: `${sainteAdresse960} 960w, ${sainteAdresse1600} 1600w`,
    src: sainteAdresse1600,
    credit: 'Painting: Claude Monet, The Beach at Sainte-Adresse',
  },
  {
    srcSet: `${pontoiseSnow960} 960w, ${pontoiseSnow1600} 1600w`,
    src: pontoiseSnow1600,
    credit: 'Painting: Camille Pissarro, The Rabbit Warren at Pontoise, Snow',
  },
] as const

// The address shown in the browser frame around the laptop screen.
export const DEMO_ADDRESS = 'gist.chukwuemelie.com'

// The book page in the phone and on the laptop.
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

// The other books in the laptop sidebar: real ones, with the covers from their Standard Ebooks editions.
export const DEMO_SHELF = [
  { title: 'With Fire and Sword', cover: withFireAndSwordCover },
  { title: 'The Secret of the Old Clock', cover: secretOfTheOldClockCover },
  { title: 'The Deluge', cover: theDelugeCover },
] as const

export type DemoCastMember = 'margaret' | 'celia' | 'ashby' | 'dowager'

export const DEMO_CAST: Record<DemoCastMember, { name: string; initial: string }> = {
  margaret: { name: 'Margaret', initial: 'M' },
  celia: { name: 'Celia', initial: 'C' },
  ashby: { name: 'Lord Ashby', initial: 'A' },
  dowager: { name: 'The Dowager', initial: 'D' },
}

// The laptop book view: a chat about chapter 6 beside its recap.
export const DEMO_CHAT = {
  question: 'Did the Dowager set this up??',
  answer: 'I think so. She moved Margaret’s name on the dance card in chapter 3, and she’s the only one smiling in this scene.',
  followUp: { before: 'The question is ', highlight: 'why she wants Ashby embarrassed', after: '. Keep an eye on her.' },
  placeholder: 'Ask about chapter 6',
} as const

export const DEMO_RECAP = {
  messages: [
    { kind: 'message', from: 'margaret', text: 'it was ONE dance' },
    { kind: 'message', from: 'celia', text: 'with the wrong brother. in front of everyone. while the orchestra stopped to watch.' },
    { kind: 'message', from: 'ashby', text: 'I was standing right there' },
    { kind: 'event', icon: 'eye', text: 'Lord Ashby left the ballroom' },
    { kind: 'message', from: 'dowager', text: 'I have never been so delighted' },
    { kind: 'message', from: 'margaret', text: 'grandmother did you PLAN this' },
    { kind: 'event', icon: 'prohibit', text: 'The Dowager has left the chat' },
  ] satisfies (
    | { kind: 'message'; from: DemoCastMember; text: string }
    | { kind: 'event'; icon: 'eye' | 'prohibit'; text: string }
  )[],
} as const
