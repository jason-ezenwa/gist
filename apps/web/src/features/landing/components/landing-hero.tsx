import { APP_CONFIG } from '@agent-app/contracts'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { PATHS } from '@/lib/auth/auth.constants'

// A placeholder hero: say what your agent does here.
export function LandingHero() {
  return (
    <section
      aria-labelledby="landing-title"
      className="flex w-full max-w-300 flex-col gap-4.5 px-5 pt-10 md:gap-6 md:px-6 md:pt-24"
    >
      <h1 id="landing-title" className="max-w-190 text-hero">
        {APP_CONFIG.tagline}.
      </h1>
      <div className="flex flex-col gap-6 md:flex-row md:flex-wrap md:items-end md:justify-between md:gap-12">
        <p className="max-w-125 text-lede text-muted-foreground">
          {APP_CONFIG.agent.name} works through it with you, and keeps what matters beside the chat.
        </p>
        <div className="flex flex-row flex-wrap gap-2 md:gap-2.5">
          <Button asChild variant="primary" size="xl">
            <Link to={PATHS.signUp}>Get started</Link>
          </Button>
          <Button asChild variant="secondary" size="xl">
            <Link to={PATHS.signIn}>Sign in</Link>
          </Button>
        </div>
      </div>
    </section>
  )
}
