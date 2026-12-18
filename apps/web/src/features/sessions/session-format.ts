import { NUMBERED_MARKER } from './sessions.constants'

// The reader's first message in a chapter's chat, sent on joining so the chat is never blank.
export function openerFor(chapterName: string): string {
  return `Let’s talk about ${chapterName}`
}

// "Ch 7" for a numbered chapter, else its marker, such as "Pro".
export function chapterMarkerLabel(marker: string): string {
  return NUMBERED_MARKER.test(marker) ? `Ch ${marker}` : marker
}
