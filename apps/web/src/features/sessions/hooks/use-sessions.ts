import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { chapterSessionQueryOptions, joinChapterChat, sessionListQueryOptions, sessionQueryOptions } from '../sessions-api'
import { SESSION_QUERY_KEYS } from '../sessions.constants'

export function useSessionList(bookId: string | null) {
  return useInfiniteQuery(sessionListQueryOptions(bookId))
}

export function useSession(sessionId: string, pollWhileWorking = false) {
  return useQuery(sessionQueryOptions(sessionId, pollWhileWorking))
}

export function useChapterSession(bookId: string, chapterId: string) {
  return useQuery(chapterSessionQueryOptions(bookId, chapterId))
}

// The Chats tab reads from these, so a change asks for them again.
export function useRefreshSessionLists() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: SESSION_QUERY_KEYS.lists })
}

// Creates the chapter's chat, or finds the one already there, and keeps it for the chat page.
export function useJoinChapterChat(bookId: string, chapterId: string) {
  const queryClient = useQueryClient()
  const refreshLists = useRefreshSessionLists()

  return useMutation({
    mutationFn: () => joinChapterChat(bookId, chapterId),
    onSuccess: (session) => {
      queryClient.setQueryData(SESSION_QUERY_KEYS.chapter(bookId, chapterId), session)
      queryClient.setQueryData(SESSION_QUERY_KEYS.detail(session.id), session)
    },
    onSettled: refreshLists,
  })
}
