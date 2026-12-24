import { APP_CONFIG } from '@gist/contracts'
import { Button } from '@/components/ui/button'
import { InstallApp } from './install-app'

// The landing hero's second action, beside Join the waitlist.
export function InstallAppButton() {
  return (
    <InstallApp>
      <Button variant="secondary" size="xl">
        Install {APP_CONFIG.name}
      </Button>
    </InstallApp>
  )
}
