import { Button } from '@/components/ui/button'
import { Callout, CalloutActions, CalloutContent, CalloutTitle } from '@/components/ui/callout'
import { BOOK_ADD_ERRORS } from '../../books.constants'
import type { BookAddError } from '../../books.types'

// Why the book couldn't be added, with a way to start again.
export function BookReadError({ error, onRetry }: { error: BookAddError; onRetry: () => void }) {
  return (
    <Callout tone="danger">
      <CalloutContent>
        <CalloutTitle>{BOOK_ADD_ERRORS[error]}</CalloutTitle>
      </CalloutContent>
      <CalloutActions>
        <Button size="sm" onClick={onRetry}>
          Try another file
        </Button>
      </CalloutActions>
    </Callout>
  )
}
