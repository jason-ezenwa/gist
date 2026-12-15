import type { SessionDetail, SessionPage } from '@gist/contracts'
import { useMutation, useQuery, useQueryClient, type InfiniteData } from '@tanstack/react-query'
import { RECAP_QUERY_KEYS } from '@/features/recaps/recaps.constants'
import { SESSION_QUERY_KEYS } from '@/features/sessions/sessions.constants'
import { addToShelf, bookQueryOptions, removeBook, shelfQueryOptions } from '../books-api'
import { BOOK_QUERY_KEYS } from '../books.constants'

export function useShelf() {
  return useQuery(shelfQueryOptions)
}

export function useBook(bookId: string) {
  return useQuery(bookQueryOptions(bookId))
}

export function useAddToShelf() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (bookId: string) => addToShelf(bookId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: BOOK_QUERY_KEYS.shelf }),
  })
}

// The book goes with its recaps and chats, so their cache goes too and the shelf and Chats lists are asked for again.
export function useRemoveBook(bookId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => removeBook(bookId),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: BOOK_QUERY_KEYS.detail(bookId) })
      queryClient.removeQueries({ queryKey: RECAP_QUERY_KEYS.book(bookId) })
      queryClient.removeQueries({ queryKey: SESSION_QUERY_KEYS.chapters(bookId) })

      queryClient.removeQueries({
        queryKey: SESSION_QUERY_KEYS.details,
        predicate: (query) => (query.state.data as SessionDetail | undefined)?.book.id === bookId,
      })

      // Its chats leave the Chats lists at once, before they are asked for again.
      queryClient.setQueriesData<InfiniteData<SessionPage>>({ queryKey: SESSION_QUERY_KEYS.lists }, (lists) =>
        lists
          ? { ...lists, pages: lists.pages.map((page) => ({ ...page, items: page.items.filter((item) => item.book.id !== bookId) })) }
          : lists,
      )

      return Promise.all([
        queryClient.invalidateQueries({ queryKey: BOOK_QUERY_KEYS.shelf }),
        queryClient.invalidateQueries({ queryKey: SESSION_QUERY_KEYS.lists }),
      ])
    },
  })
}
