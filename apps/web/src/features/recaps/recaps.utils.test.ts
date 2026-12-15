import { describe, expect, it } from 'vitest'
import { castInitial, castTone, chapterDisplayName, recapTitle } from './recaps.utils'

describe('castTone', () => {
  it('colours the cast by position: secondary, primary, brand, then card for everyone after', () => {
    expect([0, 1, 2, 3, 4, 9].map(castTone)).toEqual(['secondary', 'primary', 'brand', 'card', 'card', 'card'])
  })
})

describe('castInitial', () => {
  it('takes the first letter of a single name', () => {
    expect(castInitial('Margaret')).toBe('M')
  })

  it('skips a leading article or title', () => {
    expect(castInitial('The Dowager')).toBe('D')
    expect(castInitial('Lord Ashby')).toBe('A')
    expect(castInitial('mrs. Hale')).toBe('H')
  })

  it('keeps a title that is the whole name', () => {
    expect(castInitial('The')).toBe('T')
  })

  it('writes the initial in capitals', () => {
    expect(castInitial('celia')).toBe('C')
  })
})

describe('chapterDisplayName', () => {
  it('capitalises the chapter as said in a sentence, without a leading "the"', () => {
    expect(chapterDisplayName('chapter 7')).toBe('Chapter 7')
    expect(chapterDisplayName('the prologue')).toBe('Prologue')
  })
})

describe('recapTitle', () => {
  it('puts a numbered chapter’s number before its heading', () => {
    expect(recapTitle({ marker: '6', name: 'chapter 6', heading: 'A Most Improper Waltz' })).toBe('6 · A Most Improper Waltz')
  })

  it('uses the chapter’s name when its heading only numbers it', () => {
    expect(recapTitle({ marker: '7', name: 'chapter 7', heading: 'Chapter Seven' })).toBe('Chapter 7')
    expect(recapTitle({ marker: '7', name: 'chapter 7', heading: 'VII' })).toBe('Chapter 7')
    expect(recapTitle({ marker: '7', name: 'chapter 7', heading: '7.' })).toBe('Chapter 7')
  })

  it('uses the name alone for an extra whose heading is its name', () => {
    expect(recapTitle({ marker: 'Pro', name: 'the prologue', heading: 'Prologue' })).toBe('Prologue')
  })

  it('names an extra before a heading of its own', () => {
    expect(recapTitle({ marker: 'Pro', name: 'the prologue', heading: 'A Night in June' })).toBe('Prologue · A Night in June')
  })
})
