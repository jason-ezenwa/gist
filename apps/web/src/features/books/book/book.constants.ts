import { PATHS } from '@/lib/auth/auth.constants'
import type { ChapterState } from '../books.types'

export const SHELF_CRUMB = { label: 'Shelf', to: PATHS.home }

export const STATE_LABELS: Record<ChapterState, string> = { read: 'read', 'up-next': 'up next', locked: 'locked' }
