import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { PageHeader } from '@/components/app-frame/page-header'
import { AddToShelfButton } from '@/features/books/add-book/components/add-to-shelf-button'
import { AlreadyOnShelfCard } from '@/features/books/add-book/components/already-on-shelf-card'
import { BookDrop } from '@/features/books/add-book/components/book-drop'
import { BookPreviewCard } from '@/features/books/add-book/components/book-preview-card'
import { BookProcessingCard } from '@/features/books/add-book/components/book-processing-card'
import { BookReadError } from '@/features/books/add-book/components/book-read-error'
import { BOOK_ADD_ERRORS } from '@/features/books/books.constants'
import { bookAddError } from '@/features/books/books.utils'
import { useAddBook } from '@/features/books/add-book/hooks/use-add-book'
import { useAddToShelf } from '@/features/books/hooks/use-books'
import { ApiError } from '@/lib/api/api-fetch'
import { bookPath } from '@/lib/auth/auth.constants'

// Drop a book, watch it upload and get read, check the preview, then add it to the shelf.
export function AddBookPage() {
  const navigate = useNavigate()
  const { state, setState, add, reset } = useAddBook()
  const addToShelf = useAddToShelf()

  function confirm(bookId: string) {
    addToShelf.mutate(bookId, {
      onSuccess: (book) => navigate(bookPath(book.id)),
      onError: (error) => {
        // The same file reached the shelf in the meantime.
        if (error instanceof ApiError && error.code === 'already-on-shelf' && typeof error.body?.bookId === 'string') {
          setState({ step: 'already-on-shelf', bookId: error.body.bookId })
          return
        }

        const reason = bookAddError(error)
        if (reason === 'expired') setState({ step: 'error', error: reason })
        else toast.error(BOOK_ADD_ERRORS.failed)
      },
    })
  }

  return (
    <>
      <PageHeader title="Add book" />
      <div className="flex justify-center px-6 pt-6 pb-8 md:pt-12">
        <div className="flex w-full max-w-180 flex-col gap-8">
          <h2 className="text-title">What are we gisting about?</h2>
          {state.step === 'choose' ? <BookDrop onFile={add} /> : null}
          {state.step === 'uploading' ? <BookProcessingCard fileName={state.fileName} progress={state.progress} /> : null}
          {state.step === 'reading' ? <BookProcessingCard fileName={state.fileName} progress={null} /> : null}
          {state.step === 'preview' ? (
            <>
              <BookPreviewCard book={state.book} />
              <AddToShelfButton loading={addToShelf.isPending} onClick={() => confirm(state.book.id)} />
            </>
          ) : null}
          {state.step === 'already-on-shelf' ? <AlreadyOnShelfCard bookId={state.bookId} onAnother={reset} /> : null}
          {state.step === 'error' ? <BookReadError error={state.error} onRetry={reset} /> : null}
        </div>
      </div>
    </>
  )
}
