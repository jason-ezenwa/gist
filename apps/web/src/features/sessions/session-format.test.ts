import { describe, expect, it } from 'vitest'
import { chapterMarkerLabel, openerFor } from './session-format'

describe('openerFor', () => {
  it('asks to talk about the chapter by its name', () => {
    expect(openerFor('chapter 7')).toBe('Let’s talk about chapter 7')
  })
})

describe('chapterMarkerLabel', () => {
  it('shortens a numbered chapter and keeps any other marker as it is', () => {
    expect(chapterMarkerLabel('7')).toBe('Ch 7')
    expect(chapterMarkerLabel('Pro')).toBe('Pro')
  })
})
