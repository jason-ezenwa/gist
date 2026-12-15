import type { ToolIcon } from '@gist/contracts'
import { BookOpenTextIcon } from '@phosphor-icons/react/dist/csr/BookOpenText'
import { ChatsCircleIcon } from '@phosphor-icons/react/dist/csr/ChatsCircle'
import { GearIcon } from '@phosphor-icons/react/dist/csr/Gear'
import { ListBulletsIcon } from '@phosphor-icons/react/dist/csr/ListBullets'
import type { IconComponent } from '@/components/session/session.types'

// The only icon list the web app keeps, one per icon a tool may name. A stored
// part naming an icon not listed here falls back to the gear.
export const TOOL_ICON_COMPONENTS: Record<ToolIcon, IconComponent> = {
  list: ListBulletsIcon,
  book: BookOpenTextIcon,
  chat: ChatsCircleIcon,
}

export const FALLBACK_TOOL_STEP = { icon: GearIcon, active: 'Working', done: 'Worked', failed: "Didn't work" } as const

// Shown beside a step that errored or was cut off.
export const UNFINISHED_STEP_NOTE = "Didn't finish"

// How often an open chat asks whether a turn started elsewhere has finished.
export const TURN_POLL_INTERVAL_MS = 3000

export const SESSION_QUERY_KEYS = {
  lists: ['sessions', 'list'] as const,
  list: (bookId: string | null) => ['sessions', 'list', { bookId }] as const,
  details: ['sessions', 'detail'] as const,
  detail: (sessionId: string) => ['sessions', 'detail', sessionId] as const,
  // Every chapter chat lookup of one book.
  chapters: (bookId: string) => ['sessions', 'chapter', bookId] as const,
  chapter: (bookId: string, chapterId: string) => ['sessions', 'chapter', bookId, chapterId] as const,
}

export const RUNNING_STATES: ReadonlySet<string> = new Set(['input-streaming', 'input-available'])

// "Ch 7" for a numbered chapter in the Chats tab.
export const NUMBERED_MARKER = /^\d+$/

export const ALL = 'all'
