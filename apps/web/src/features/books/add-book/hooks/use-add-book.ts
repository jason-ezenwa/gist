import { useMutation } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { uploadBook } from '../../books-api'
import { bookAddError, bookFileProblem } from '../../books.utils'
import type { AddBookStep } from '../add-book.types'

// Add book up to the preview: upload with progress, then the server reads the book.
// Leaving the page stops an upload still running.
export function useAddBook() {
  const [state, setState] = useState<AddBookStep>({ step: 'choose' })
  const controllerRef = useRef<AbortController | null>(null)

  useEffect(() => () => controllerRef.current?.abort(), [])

  const upload = useMutation({
    mutationFn: ({ file, signal }: { file: File; signal: AbortSignal }) =>
      uploadBook(file, {
        signal,
        onProgress: ({ loaded, total }) => {
          if (total > 0) setState({ step: 'uploading', fileName: file.name, progress: loaded / total })
        },
        onUploaded: () => setState({ step: 'reading', fileName: file.name }),
      }),
    onSuccess: (response, { signal }) => {
      if (signal.aborted) return

      setState(
        response.result === 'draft'
          ? { step: 'preview', book: response.book }
          : { step: 'already-on-shelf', bookId: response.bookId },
      )
    },
    onError: (error, { signal }) => {
      if (signal.aborted) return
      setState({ step: 'error', error: bookAddError(error) })
    },
  })

  function add(file: File) {
    const problem = bookFileProblem(file)

    if (problem) {
      setState({ step: 'error', error: problem })
      return
    }

    controllerRef.current?.abort()
    const controller = new AbortController()
    controllerRef.current = controller

    setState({ step: 'uploading', fileName: file.name, progress: 0 })
    upload.mutate({ file, signal: controller.signal })
  }

  function reset() {
    controllerRef.current?.abort()
    setState({ step: 'choose' })
  }

  return { state, setState, add, reset }
}
