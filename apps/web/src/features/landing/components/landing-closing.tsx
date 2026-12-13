import { Link } from 'react-router'
import { Wordmark } from '@/components/brand/wordmark'
import { Button } from '@/components/ui/button'
import { PATHS } from '@/lib/auth/auth.constants'
import { LANDING_COPY } from '../landing.constants'

// The last ask, then the footer.
export function LandingClosing() {
  return (
    <>
      <section
        aria-labelledby="landing-closing"
        className="flex flex-col gap-6 px-6 pt-20 pb-16 md:items-center md:gap-8 md:px-0 md:pt-12 md:pb-28 md:text-center"
      >
        <h2 id="landing-closing" className="text-section">
          {LANDING_COPY.closingHeading}
        </h2>
        <Button asChild variant="primary" size="xl" className="w-full md:w-auto">
          <Link to={PATHS.signUp}>{LANDING_COPY.closingAction}</Link>
        </Button>
      </section>
      <footer className="flex items-center border-t border-border px-6 pt-6 pb-10 md:px-0 md:pt-8 md:pb-12">
        <Wordmark />
      </footer>
    </>
  )
}
