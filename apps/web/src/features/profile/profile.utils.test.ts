import type { ProfileResponse } from '@gist/contracts'
import { describe, expect, it } from 'vitest'
import { changedPreferences } from './profile.utils'

const PROFILE: ProfileResponse = {
  id: 'profile-1',
  genres: ['romance', 'mysteries'],
  recapStyle: 'messy',
  createdAt: '2026-01-02T00:00:00.000Z',
  updatedAt: '2026-01-02T00:00:00.000Z',
}

describe('changedPreferences', () => {
  it('is null when nothing changed, whatever order the genres were picked in', () => {
    expect(changedPreferences(PROFILE, { genres: ['mysteries', 'romance'], recapStyle: 'messy' })).toBeNull()
  })

  it('keeps only the recap style when only it changed', () => {
    expect(changedPreferences(PROFILE, { genres: ['romance', 'mysteries'], recapStyle: 'brief' })).toEqual({ recapStyle: 'brief' })
  })

  it('keeps only the genres when only they changed', () => {
    expect(changedPreferences(PROFILE, { genres: ['romance'], recapStyle: 'messy' })).toEqual({ genres: ['romance'] })
  })

  it('keeps both when both changed', () => {
    expect(changedPreferences(PROFILE, { genres: ['memoir'], recapStyle: 'thoughtful' })).toEqual({
      genres: ['memoir'],
      recapStyle: 'thoughtful',
    })
  })
})
