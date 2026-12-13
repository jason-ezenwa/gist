import type { ChapterLabel } from '@gist/contracts'
import { isOneOf } from '@gist/contracts'
import { ApiError } from '@/lib/api/api-fetch'
import { ALL_DIGITS, BOOK_FILE_EXTENSIONS, BOOK_UPLOAD, GENERATED_COVER_COLOURS, LEADING_THE } from './books.constants'
import type { BookAddError, ChapterState, GeneratedCoverColour } from './books.types'

// "the prologue" → "Prologue".
function extraName(name: string): string {
  const bare = name.replace(LEADING_THE, '')
  return bare.charAt(0).toUpperCase() + bare.slice(1)
}

// Consecutive numbers collect into runs: [1, 2, 3, 5] → "Chapters 1–3, 5".
function numberedPart(numbers: number[]): string {
  const runs: [number, number][] = []

  for (const number of numbers) {
    const last = runs[runs.length - 1]
    if (last && number === last[1] + 1) last[1] = number
    else runs.push([number, number])
  }

  const written = runs.map(([first, end]) => (first === end ? String(first) : `${first}–${end}`))
  return `${numbers.length === 1 ? 'Chapter' : 'Chapters'} ${written.join(', ')}`
}

// The preview's chapter run: "Prologue · Chapters 1–18 · Epilogue".
// Numbered chapters (all-digit markers) between two extras make one part; any other marker is an extra.
export function chapterRun(chapters: ChapterLabel[]): string {
  const parts: string[] = []
  let numbers: number[] = []

  for (const chapter of chapters) {
    if (ALL_DIGITS.test(chapter.marker)) {
      numbers.push(Number(chapter.marker))
      continue
    }

    if (numbers.length > 0) parts.push(numberedPart(numbers))
    numbers = []
    parts.push(extraName(chapter.name))
  }

  if (numbers.length > 0) parts.push(numberedPart(numbers))

  return parts.join(' · ')
}

// A stable pick from the title (FNV-1a), so a book keeps its colour everywhere and on every visit.
export function generatedCoverColour(title: string): GeneratedCoverColour {
  let hash = 0x811c9dc5

  for (const char of title) {
    hash ^= char.codePointAt(0) ?? 0
    hash = Math.imul(hash, 0x01000193)
  }

  return GENERATED_COVER_COLOURS[(hash >>> 0) % GENERATED_COVER_COLOURS.length]
}

// Checked before uploading, so a wrong file never waits on the network. The server checks again.
export function bookFileProblem(file: Pick<File, 'name' | 'type' | 'size'>): BookAddError | null {
  const name = file.name.toLowerCase()
  const typeFits = isOneOf(BOOK_UPLOAD.mimeTypes, file.type) || BOOK_FILE_EXTENSIONS.some((extension) => name.endsWith(extension))

  if (!typeFits) return 'wrong-type'
  if (file.size > BOOK_UPLOAD.maxBytes) return 'too-large'
  return null
}

// Some systems give an EPUB no type, and the server checks the declared one.
export function withBookType(file: File): File {
  if (isOneOf(BOOK_UPLOAD.mimeTypes, file.type)) return file
  const type = file.name.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'application/epub+zip'
  return new File([file], file.name, { type })
}

// Why an upload or "Add to my shelf" failed, as the page words it.
export function bookAddError(error: unknown): BookAddError {
  if (!(error instanceof ApiError)) return 'failed'
  if (error.code === 'book-unreadable') return 'unreadable'
  if (error.status === 400) return 'wrong-type'
  if (error.status === 404) return 'expired'
  if (error.status === 413) return 'too-large'
  if (error.status === 429) return 'throttled'
  return 'failed'
}

// Finished chapters are read, the first unfinished is up next, the rest are locked.
export function chapterStates(chapters: { finishedAt: string | null }[]): ChapterState[] {
  const upNext = chapters.findIndex((chapter) => !chapter.finishedAt)
  return chapters.map((chapter, index) => (chapter.finishedAt ? 'read' : index === upNext ? 'up-next' : 'locked'))
}
