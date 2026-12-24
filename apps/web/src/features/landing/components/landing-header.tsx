import { Link } from 'react-router'
import { Wordmark } from '@/components/brand/wordmark'
import { Button } from '@/components/ui/button'
import { PATHS, WAITLIST_URL } from '@/lib/auth/auth.constants'

export function LandingHeader() {
  return (
    <header className="flex h-14 items-center justify-between gap-4 pr-3 pl-6 md:h-20 md:px-0">
      <Wordmark />
      <nav aria-label="Account" className="flex items-center gap-2">
        <Button asChild variant="ghost-ink" size="xl">
          <Link to={PATHS.signIn}>Sign in</Link>
        </Button>
        <Button asChild variant="primary" size="xl" className="max-md:hidden">
          <a href={WAITLIST_URL} target="_blank" rel="noreferrer">
            Join the waitlist
          </a>
        </Button>
      </nav>
    </header>
  )
}
