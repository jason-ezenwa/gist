import type { CreateProfileRequest, Genre, ProfileResponse, UpdateProfileRequest } from '@gist/contracts'

function sameGenres(a: readonly Genre[], b: readonly Genre[]): boolean {
  if (a.length !== b.length) return false
  const before = new Set(a)
  return b.every((genre) => before.has(genre))
}

// Only the preferences that differ from the saved profile; null when nothing changed.
export function changedPreferences(profile: ProfileResponse, values: CreateProfileRequest): UpdateProfileRequest | null {
  const changes: UpdateProfileRequest = {}
  if (!sameGenres(profile.genres, values.genres)) changes.genres = values.genres
  if (profile.recapStyle !== values.recapStyle) changes.recapStyle = values.recapStyle
  return Object.keys(changes).length > 0 ? changes : null
}
