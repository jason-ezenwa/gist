import { NOT_INVITED_MESSAGE } from '@gist/contracts'
import { Alert, AlertDescription } from '@/components/ui/alert'

// Sign-up's answer to an email that isn't on the beta invite list.
export function NotInvitedAlert() {
  return (
    <Alert variant="warning">
      <AlertDescription>{NOT_INVITED_MESSAGE}</AlertDescription>
    </Alert>
  )
}
