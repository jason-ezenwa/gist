import { recapStyleLabel } from '@gist/contracts'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { useCurrentUser } from '@/hooks/use-current-user'
import { getInitials } from '@/lib/get-initials'
import { ACCOUNT_NAME_ID } from '../profile.constants'
import { useProfile } from '../use-profile'

// The top of the You page: who is signed in, the account's email, and the recap style they read with.
export function AccountDetails() {
  const { data: user, isPending, isError } = useCurrentUser()
  const { data: profile } = useProfile()

  if (isPending) return <Skeleton className="h-16 w-full max-w-72" />

  if (isError) {
    return (
      <Alert variant="destructive">
        <AlertDescription>We couldn't load your account. Refresh to try again.</AlertDescription>
      </Alert>
    )
  }

  return (
    <section aria-labelledby={ACCOUNT_NAME_ID} className="flex items-center gap-4 pt-2">
      <Avatar size="xl" aria-hidden="true">
        <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
      </Avatar>
      <div className="flex min-w-0 flex-col items-start gap-1">
        <h2 id={ACCOUNT_NAME_ID} className="max-w-full truncate text-name">
          {user.name}
        </h2>
        <p className="max-w-full text-small wrap-anywhere text-muted-foreground">{user.email}</p>
        {profile ? <Badge variant="tag">{recapStyleLabel(profile.recapStyle)} recaps</Badge> : null}
      </div>
    </section>
  )
}
