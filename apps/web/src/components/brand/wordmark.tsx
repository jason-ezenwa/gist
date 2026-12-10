import { APP_CONFIG } from '@agent-app/contracts'
import { Link } from 'react-router'
import { PATHS } from '@/lib/auth/auth.constants'
import { Mark } from './mark'

export function Wordmark() {
  return (
    <Link to={PATHS.landing} className="flex items-center gap-1.25 text-wordmark text-foreground">
      <Mark />
      {APP_CONFIG.name}
    </Link>
  )
}
