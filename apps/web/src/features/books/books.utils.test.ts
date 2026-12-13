import { describe, expect, it } from 'vitest'
import { GENERATED_COVER_COLOURS } from './books.constants'
import { bookFileProblem, chapterRun, chapterStates, generatedCoverColour, withBookType } from './books.utils'

const numbered = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => ({ marker: String(from + i), name: `chapter ${from + i}` }))

describe('chapterRun', () => {
  it('collects consecutive numbered chapters into one run', () => {
    expect(chapterRun(numbered(1, 24))).toBe('Chapters 1–24')
  })

  it('writes extras at both ends from their names, without a leading "the"', () => {
    const chapters = [
      { marker: 'Pro', name: 'the prologue' },
      ...numbered(1, 18),
      { marker: 'Epi', name: 'the epilogue' },
    ]

    expect(chapterRun(chapters)).toBe('Prologue · Chapters 1–18 · Epilogue')
  })

  it('shows a gap in the numbering honestly', () => {
    expect(chapterRun([...numbered(1, 5), ...numbered(7, 18)])).toBe('Chapters 1–5, 7–18')
  })

  it('names a single numbered chapter in the singular', () => {
    expect(chapterRun([{ marker: 'Pro', name: 'the prologue' }, ...numbered(1, 1)])).toBe('Prologue · Chapter 1')
  })

  it('lists a book made only of extras by their names', () => {
    const chapters = [
      { marker: 'Intro', name: 'the introduction' },
      { marker: 'Pt1', name: 'part one' },
      { marker: 'Aft', name: 'the afterword' },
    ]

    expect(chapterRun(chapters)).toBe('Introduction · Part one · Afterword')
  })
})

describe('generatedCoverColour', () => {
  it('picks the same colour for the same title every time', () => {
    expect(generatedCoverColour('Small Fires')).toBe(generatedCoverColour('Small Fires'))
  })

  it('spreads titles over all five colours', () => {
    const titles = ['Small Fires', 'Paper Moons', 'Loud Weather', 'Sunday Bread', 'Night Swim', 'The Quiet Hours', 'Salt and Iron', 'The Lantern Keeper', 'The Duchess Affair', 'Middlemarch', 'Persuasion', 'Emma']
    const picked = new Set(titles.map(generatedCoverColour))

    expect([...picked].sort()).toEqual([...GENERATED_COVER_COLOURS].sort())
  })
})

describe('bookFileProblem', () => {
  it('accepts an EPUB or a PDF up to 50 MB, by type or by extension', () => {
    expect(bookFileProblem({ name: 'book.epub', type: 'application/epub+zip', size: 1024 })).toBeNull()
    expect(bookFileProblem({ name: 'book.PDF', type: '', size: 50 * 1024 * 1024 })).toBeNull()
  })

  it('refuses any other kind of file', () => {
    expect(bookFileProblem({ name: 'notes.docx', type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', size: 1024 })).toBe('wrong-type')
  })

  it('refuses a file over 50 MB', () => {
    expect(bookFileProblem({ name: 'book.pdf', type: 'application/pdf', size: 50 * 1024 * 1024 + 1 })).toBe('too-large')
  })
})

describe('chapterStates', () => {
  it('marks finished chapters read, the first unfinished one up next and the rest locked', () => {
    const chapters = [
      { finishedAt: '2026-12-01T00:00:00.000Z' },
      { finishedAt: null },
      { finishedAt: null },
    ]

    expect(chapterStates(chapters)).toEqual(['read', 'up-next', 'locked'])
  })
})

describe('withBookType', () => {
  it.each([
    ['book.epub', 'application/epub+zip'],
    ['Book.PDF', 'application/pdf'],
  ])('gives %s with no type the type its extension implies', (name, type) => {
    expect(withBookType(new File(['x'], name, { type: '' })).type).toBe(type)
  })

  it('keeps a file that already has a book type', () => {
    const file = new File(['x'], 'book.bin', { type: 'application/pdf' })
    expect(withBookType(file)).toBe(file)
  })
})
