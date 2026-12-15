import type { FinishChapterRequest, FinishChapterResponse, RecapResponse } from '@gist/contracts'
import { queryOptions } from '@tanstack/react-query'
import { apiFetch } from '@/lib/api/api-fetch'
import { RECAP_POLL_INTERVAL_MS, RECAP_QUERY_KEYS } from './recaps.constants'

function chapterUrl(bookId: string, chapterId: string): string {
  return `/api/books/${encodeURIComponent(bookId)}/chapters/${encodeURIComponent(chapterId)}`
}

// Asked for again while it is written, until it is ready or has failed.
export function recapQueryOptions(bookId: string, chapterId: string) {
  return queryOptions({
    queryKey: RECAP_QUERY_KEYS.detail(bookId, chapterId),
    queryFn: () => apiFetch<RecapResponse>(`${chapterUrl(bookId, chapterId)}/recap`),
    refetchInterval: (query) => (query.state.data?.status === 'writing' ? RECAP_POLL_INTERVAL_MS : false),
  })
}

// Finishes the next chapter; its recap starts being written in the background.
export function finishChapter(bookId: string, chapterId: string): Promise<FinishChapterResponse> {
  const request: FinishChapterRequest = { finished: true }
  return apiFetch<FinishChapterResponse>(chapterUrl(bookId, chapterId), { method: 'PATCH', body: JSON.stringify(request) })
}

// Try again, for a failed recap only.
export function retryRecap(bookId: string, chapterId: string): Promise<RecapResponse> {
  return apiFetch<RecapResponse>(`${chapterUrl(bookId, chapterId)}/recap`, { method: 'POST' })
}
