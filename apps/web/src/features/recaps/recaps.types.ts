import type { CAST_TONES } from './recaps.constants'

// An avatar's colour, picked by the character's place in the cast.
export type CastTone = (typeof CAST_TONES)[number]
