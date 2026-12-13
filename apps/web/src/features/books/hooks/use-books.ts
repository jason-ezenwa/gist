import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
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

// The book's page is gone afterwards, so its cache goes too.
export function useRemoveBook(bookId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => removeBook(bookId),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: BOOK_QUERY_KEYS.detail(bookId) })
      return queryClient.invalidateQueries({ queryKey: BOOK_QUERY_KEYS.shelf })
    },
  })
}
