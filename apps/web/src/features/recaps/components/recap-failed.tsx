import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Callout, CalloutActions, CalloutContent, CalloutTitle } from '@/components/ui/callout'
import { useRetryRecap } from '../hooks/use-recaps'

// The recap couldn't be written. Try again starts it over.
export function RecapFailed({ bookId, chapterId }: { bookId: string; chapterId: string }) {
  const retry = useRetryRecap(bookId, chapterId)

  return (
    <Callout tone="danger">
      <CalloutContent>
        <CalloutTitle>We couldn't write this recap</CalloutTitle>
      </CalloutContent>
      <CalloutActions>
        <Button
          size="sm"
          loading={retry.isPending}
          onClick={() => retry.mutate(undefined, { onError: () => toast.error("We couldn't try again. Try once more.") })}
        >
          Try again
        </Button>
      </CalloutActions>
    </Callout>
  )
}
