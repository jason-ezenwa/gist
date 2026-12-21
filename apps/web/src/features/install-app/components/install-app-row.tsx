import { DeviceMobileIcon } from '@phosphor-icons/react/dist/csr/DeviceMobile'
import { APP_CONFIG } from '@gist/contracts'
import { Card } from '@/components/ui/card'
import { PreferenceRow } from '@/features/profile/components/preference-row'
import { useInstallApp } from '../hooks/use-install-app'
import { InstallApp } from './install-app'

// The You page's group for installing the app, left out where it can't be installed.
export function InstallAppRow() {
  const { available } = useInstallApp()

  if (!available) return null

  return (
    <Card variant="list" role="region" aria-label="Install the app">
      <InstallApp>
        <PreferenceRow icon={<DeviceMobileIcon />} label={`Install ${APP_CONFIG.name}`} />
      </InstallApp>
    </Card>
  )
}
