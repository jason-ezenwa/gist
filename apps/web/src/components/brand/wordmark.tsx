import { APP_CONFIG } from '@gist/contracts'
import { Link } from 'react-router'
import { PATHS } from '@/lib/auth/auth.constants'

// The name in lowercase, closed by a lime dot ringed in ink.
export function Wordmark() {
  return (
    <Link to={PATHS.landing} className="flex items-baseline text-wordmark text-foreground lowercase">
      {APP_CONFIG.name}
      <span aria-hidden="true" className="ml-0.5 size-1.5 rounded-full bg-brand ring-1 ring-foreground" />
    </Link>
  )
}
