import type { ChapterLabel, RecapResponse } from '@gist/contracts'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { bookQueryOptions } from '@/features/books/books-api'
import { BOOK_QUERY_KEYS } from '@/features/books/books.constants'
import { ApiError } from '@/lib/api/api-fetch'
import { finishChapter, recapQueryOptions, retryRecap } from '../recaps-api'
import { RECAP_QUERY_KEYS } from '../recaps.constants'

export function useRecap(bookId: string, chapterId: string) {
  return useQuery(recapQueryOptions(bookId, chapterId))
}

// Finds the named chapter in a fresh read: the shelf only has its label, and a cached book can lag another device.
// One finished meanwhile is refused here; either way the book and shelf refetch so the button catches up.
export function useFinishChapter(bookId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (label: ChapterLabel) => {
      const book = await queryClient.fetchQuery({ ...bookQueryOptions(bookId), staleTime: 0 })
      // Only the next unfinished chapter can be finished, and only if it is the one the button names.
      const target = book.chapters.find((chapter) => !chapter.finishedAt)
      if (!target || target.marker !== label.marker || target.name !== label.name) throw new ApiError(409, 'Not the next chapter', { code: 'chapter-not-next' })
      return finishChapter(bookId, target.id)
    },
    onSuccess: ({ chapter, recap }) => {
      queryClient.setQueryData<RecapResponse>(RECAP_QUERY_KEYS.detail(bookId, chapter.id), recap)
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: BOOK_QUERY_KEYS.all }),
  })
}

export function useRetryRecap(bookId: string, chapterId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => retryRecap(bookId, chapterId),
    onSuccess: (recap) => {
      queryClient.setQueryData<RecapResponse>(RECAP_QUERY_KEYS.detail(bookId, chapterId), recap)
      return queryClient.invalidateQueries({ queryKey: BOOK_QUERY_KEYS.detail(bookId) })
    },
  })
}
