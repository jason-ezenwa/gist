import { Button } from '@/components/ui/button'
import { InstallAppButton } from '@/features/install-app/components/install-app-button'
import { WAITLIST_URL } from '@/lib/auth/auth.constants'
import { LANDING_COPY } from '../landing.constants'
import { LandingHeader } from './landing-header'
import { PaintedBackdrop } from './painted-backdrop'
import { BookScreen } from './showcase/book-screen'
import { BrowserFrame } from './showcase/browser-frame'
import { LaptopBookScreen } from './showcase/laptop-book-screen'
import { PhoneFrame } from './showcase/phone-frame'

// The header and headline over a painting, with the book page rising out of it: in a phone on phones, in a
// browser window from md. The painting's bottom edge cuts the screen off.
export function LandingHero() {
  return (
    <section
      aria-labelledby="landing-title"
      className="relative h-210 overflow-hidden md:h-245 lg:h-275 xl:h-295 md:[--browser-scale:0.46] [--phone-scale:0.78] lg:[--browser-scale:0.62] xl:[--browser-scale:0.76]"
    >
      <PaintedBackdrop />
      <div className="relative mx-auto max-w-320 md:px-10">
        <LandingHeader />
        <div className="flex flex-col items-center gap-4 px-6 pt-6 text-center md:gap-6 md:px-0 md:pt-18">
          <h1 id="landing-title" className="text-hero">
            {LANDING_COPY.headline} <br />
            <span className="rounded-md bg-brand box-decoration-clone px-1.5 text-brand-foreground md:rounded-xl md:px-2.5">
              {LANDING_COPY.headlineHighlight}
            </span>
          </h1>
          <p className="max-w-130 text-lede text-muted-foreground">{LANDING_COPY.lede}</p>
          <div className="flex flex-wrap justify-center gap-2 pt-2 md:gap-2.5">
            <Button asChild variant="primary" size="xl">
              <a href={WAITLIST_URL} target="_blank" rel="noreferrer">
                Join the waitlist
              </a>
            </Button>
            <InstallAppButton />
          </div>
        </div>
        <PhoneFrame className="mt-14 md:hidden">
          <BookScreen />
        </PhoneFrame>
        <div className="flex justify-center pt-18 max-md:hidden">
          <BrowserFrame>
            <LaptopBookScreen />
          </BrowserFrame>
        </div>
      </div>
    </section>
  )
}
