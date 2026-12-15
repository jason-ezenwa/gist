import { UTCDate } from '@date-fns/utc'
import { format } from 'date-fns'
import { NUMBERED_MARKER } from './sessions.constants'

// "December 1". The monthly cap resets on the UTC calendar month, so the date is read in UTC.
export function formatResetDate(iso: string): string {
  return format(new UTCDate(iso), 'MMMM d')
}

// The reader's first message in a chapter's chat, sent on joining so the chat is never blank.
export function openerFor(chapterName: string): string {
  return `Let’s talk about ${chapterName}`
}

// "Ch 7" for a numbered chapter, else its marker, such as "Pro".
export function chapterMarkerLabel(marker: string): string {
  return NUMBERED_MARKER.test(marker) ? `Ch ${marker}` : marker
}
