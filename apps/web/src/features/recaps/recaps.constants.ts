// By cast position: the most prominent character first. Everyone after the third is card,
// which keeps brand (lime) to one avatar.
export const CAST_TONES = ['secondary', 'primary', 'brand', 'card'] as const

// Words skipped for a name's initial, so "The Dowager" is D and "Lord Ashby" is A.
export const NAME_PREFIXES: ReadonlySet<string> = new Set([
  'the', 'a', 'an', 'lord', 'lady', 'sir', 'dame', 'mr', 'mrs', 'ms', 'miss', 'dr', 'professor', 'captain', 'king', 'queen', 'prince', 'princess', 'aunt', 'uncle',
])

// A heading made only of these numbers the chapter, as in "Chapter Seven" or "VII".
export const NUMBERING_HEADING = /^(?:chapter|ch\.?)?\s*(?:\d+|[ivxlcdm]+|(?:(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred)[\s-]*)+)\.?$/i

export const LEADING_THE = /^the\s+/i

export const ALL_DIGITS = /^\d+$/

// How often a recap being written is asked for again, so it shows without a reload.
export const RECAP_POLL_INTERVAL_MS = 2000

export const RECAP_QUERY_KEYS = {
  book: (bookId: string) => ['recaps', bookId] as const,
  detail: (bookId: string, chapterId: string) => ['recaps', bookId, chapterId] as const,
}
