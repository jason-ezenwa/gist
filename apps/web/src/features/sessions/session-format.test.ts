import { describe, expect, it } from 'vitest'
import { chapterMarkerLabel, formatResetDate, openerFor } from './session-format'

describe('formatResetDate', () => {
  it('reads the reset in UTC, so the first of the month never shows as the last day of the one before', () => {
    expect(formatResetDate('2026-12-01T00:00:00.000Z')).toBe('December 1')
  })
})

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
