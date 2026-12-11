import { SignOutIcon } from '@phosphor-icons/react/dist/csr/SignOut'
import { Card } from '@/components/ui/card'
import { useSignOut } from '@/hooks/use-sign-out'
import { PreferenceRow } from './preference-row'

// The account group on the You page. It holds Sign out until there is an account page to link to.
export function SignOutRow() {
  const signOut = useSignOut()

  return (
    <Card variant="list" role="region" aria-label="Account">
      <PreferenceRow icon={<SignOutIcon />} label="Sign out" onClick={signOut} />
    </Card>
  )
}
