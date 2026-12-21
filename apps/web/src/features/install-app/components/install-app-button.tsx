import { Button } from '@/components/ui/button'
import { InstallApp } from './install-app'

// The landing hero's second action, beside Get started.
export function InstallAppButton() {
  return (
    <InstallApp>
      <Button variant="secondary" size="xl">
        Install app
      </Button>
    </InstallApp>
  )
}
