import { SignOutIcon } from '@phosphor-icons/react/dist/csr/SignOut'
import { Link } from 'react-router'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { useCurrentUser } from '@/hooks/use-current-user'
import { useFirstName } from '@/hooks/use-first-name'
import { useSignOut } from '@/hooks/use-sign-out'
import { PATHS } from '@/lib/auth/auth.constants'
import { getInitials } from '@/lib/get-initials'

// The foot of the laptop navigation: who is reading, a way to the You page, and sign out.
export function AccountCard() {
  const { data: user } = useCurrentUser()
  const firstName = useFirstName()
  const signOut = useSignOut()

  return (
    <Card size="sm" className="mt-auto flex-row items-center gap-2.5 p-2">
      <Link to={PATHS.profile} className="flex min-w-0 flex-1 items-center gap-2.5 rounded-md text-ui-strong outline-none focus-visible:outline-2 focus-visible:outline-ring">
        <Avatar aria-hidden="true">
          <AvatarFallback>{user ? getInitials(user.name) : null}</AvatarFallback>
        </Avatar>
        <span className="truncate">{firstName}</span>
      </Link>
      <Button variant="ghost" size="icon-sm" aria-label="Sign out" onClick={signOut}>
        <SignOutIcon aria-hidden="true" />
      </Button>
    </Card>
  )
}
