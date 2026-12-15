import type { BookChapter } from '@gist/contracts'
import { ALL_DIGITS, CAST_TONES, LEADING_THE, NAME_PREFIXES, NUMBERING_HEADING } from './recaps.constants'
import type { CastTone } from './recaps.types'

export function castTone(position: number): CastTone {
  return CAST_TONES[Math.min(position, CAST_TONES.length - 1)]
}

// The first letter of the name, past any leading article or title.
export function castInitial(name: string): string {
  const words = name.trim().split(/\s+/)
  const word = words.find((candidate) => !NAME_PREFIXES.has(candidate.toLowerCase().replace(/\.$/, ''))) ?? words[0] ?? ''
  return word.charAt(0).toUpperCase()
}

// "chapter 7" → "Chapter 7", "the prologue" → "Prologue".
export function chapterDisplayName(name: string): string {
  const bare = name.replace(LEADING_THE, '')
  return bare.charAt(0).toUpperCase() + bare.slice(1)
}

function headingNamesChapter(chapter: Pick<BookChapter, 'name' | 'heading'>): boolean {
  const heading = chapter.heading.trim().replace(LEADING_THE, '').toLowerCase()
  return NUMBERING_HEADING.test(heading) || heading === chapter.name.replace(LEADING_THE, '').toLowerCase()
}

// "6 · A Most Improper Waltz", or just "Chapter 7" when the heading only numbers it.
export function recapTitle(chapter: Pick<BookChapter, 'marker' | 'name' | 'heading'>): string {
  const name = chapterDisplayName(chapter.name)
  if (headingNamesChapter(chapter)) return name
  return `${ALL_DIGITS.test(chapter.marker) ? chapter.marker : name} · ${chapter.heading.trim()}`
}
