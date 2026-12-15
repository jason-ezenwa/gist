import type { SessionDetail, SessionPage } from '@gist/contracts'
import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query'
import { ApiError, apiFetch } from '@/lib/api/api-fetch'
import { API_BASE_URL } from '@/lib/api/base-url'
import { SESSION_QUERY_KEYS, TURN_POLL_INTERVAL_MS } from './sessions.constants'

function sessionUrl(sessionId: string): string {
  return `/api/sessions/${encodeURIComponent(sessionId)}`
}

function chapterSessionUrl(bookId: string, chapterId: string): string {
  return `/api/books/${encodeURIComponent(bookId)}/chapters/${encodeURIComponent(chapterId)}/session`
}

// Absolute: the chat transport calls fetch itself, without apiFetch's base URL.
export function turnsUrl(sessionId: string): string {
  return `${API_BASE_URL}${sessionUrl(sessionId)}/turns`
}

// The Chats tab: newest activity first, a page at a time, for every book or one. `nextCursor` is null on the last page.
export function sessionListQueryOptions(bookId: string | null) {
  return infiniteQueryOptions({
    queryKey: SESSION_QUERY_KEYS.list(bookId),
    queryFn: ({ pageParam }) => {
      const params = new URLSearchParams()
      if (bookId) params.set('bookId', bookId)
      if (pageParam) params.set('cursor', pageParam)
      const query = params.toString()
      return apiFetch<SessionPage>(`/api/sessions${query ? `?${query}` : ''}`)
    },
    initialPageParam: null as string | null,
    getNextPageParam: (page) => page.nextCursor,
  })
}

// `pollWhileWorking` keeps asking while a turn started elsewhere runs, so the reply shows once it lands.
export function sessionQueryOptions(sessionId: string, pollWhileWorking = false) {
  return queryOptions({
    queryKey: SESSION_QUERY_KEYS.detail(sessionId),
    queryFn: () => apiFetch<SessionDetail>(sessionUrl(sessionId)),
    refetchInterval: (query) =>
      pollWhileWorking && query.state.data?.status === 'working' ? TURN_POLL_INTERVAL_MS : false,
  })
}

// A chapter's chat, or null before the reader has joined it.
export function chapterSessionQueryOptions(bookId: string, chapterId: string) {
  return queryOptions({
    queryKey: SESSION_QUERY_KEYS.chapter(bookId, chapterId),
    queryFn: () =>
      apiFetch<SessionDetail>(chapterSessionUrl(bookId, chapterId)).catch((error: unknown) => {
        if (error instanceof ApiError && error.status === 404) return null
        throw error
      }),
  })
}

// Joins the chapter's chat: creates it, or answers the one already there. Only for a ready recap.
export function joinChapterChat(bookId: string, chapterId: string): Promise<SessionDetail> {
  return apiFetch<SessionDetail>(chapterSessionUrl(bookId, chapterId), { method: 'POST' })
}

// Stops the turn answering `messageId`. Resolves once the server has dropped its reply and released the session.
export function stopTurn(sessionId: string, messageId: string): Promise<void> {
  return apiFetch<void>(`${sessionUrl(sessionId)}/turns/stop`, { method: 'POST', body: JSON.stringify({ messageId }) })
}
