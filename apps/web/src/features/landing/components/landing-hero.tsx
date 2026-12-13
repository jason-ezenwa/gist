import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { PATHS } from '@/lib/auth/auth.constants'
import { HERO_STICKERS, LANDING_COPY } from '../landing.constants'
import { BookScreen } from './showcase/book-screen'
import { ChatSticker } from './showcase/chat-sticker'
import { LanternKeeperCover, SmallFiresCover } from './showcase/landing-covers'
import { PhoneFrame } from './showcase/phone-frame'
import { ShowcasePanel } from './showcase/showcase-panel'
import { TiltedCover } from './showcase/tilted-cover'

// The headline straight under the top bar, then the book page in a phone, with covers behind it and the
// group chat's stickers over it. From md everything is centred, with the panel below the text.
export function LandingHero() {
  return (
    <section
      aria-labelledby="landing-title"
      className="flex flex-col md:items-center md:gap-14 md:pt-16 md:pb-24"
    >
      <div className="flex flex-col gap-4 px-6 pt-6 pb-8 md:max-w-200 md:items-center md:gap-6 md:p-0 md:text-center">
        <h1 id="landing-title" className="text-hero">
          {LANDING_COPY.headline}{' '}
          {/* A block of its own lines, so the lime never reaches up into the line above. */}
          <span className="mt-1 inline-block rounded-md bg-brand px-1.5 text-brand-foreground md:mt-1.5 md:rounded-lg md:px-2">
            {LANDING_COPY.headlineHighlight}
          </span>
        </h1>
        <p className="max-w-110 text-lede text-muted-foreground">{LANDING_COPY.lede}</p>
        <div className="pt-2">
          <Button asChild variant="primary" size="xl" className="w-full md:w-auto">
            <Link to={PATHS.signUp}>Get started</Link>
          </Button>
        </div>
      </div>
      <ShowcasePanel tone="pebble" className="mx-4 h-125 [--phone-scale:0.62] md:mx-0 md:h-150 md:w-full md:[--phone-scale:0.72]">
        <TiltedCover className="top-50 -left-7 w-30 -rotate-12 md:top-52.5 md:left-[calc(50%-270px)] md:w-37.5">
          <LanternKeeperCover />
        </TiltedCover>
        <TiltedCover className="top-30 -right-7 w-30 rotate-10 md:top-32.5 md:right-[calc(50%-270px)] md:w-37.5">
          <SmallFiresCover />
        </TiltedCover>
        <PhoneFrame className="top-10 md:top-18">
          <BookScreen />
        </PhoneFrame>
        <ChatSticker tone="paper" className="top-95 left-4 -rotate-4 md:top-107.5 md:left-[calc(50%-254px)]">
          {HERO_STICKERS.surprise}
        </ChatSticker>
        <ChatSticker tone="lime" className="top-110 right-4 rotate-3 md:top-125 md:right-[calc(50%-262px)]">
          {HERO_STICKERS.spoilers}
        </ChatSticker>
      </ShowcasePanel>
    </section>
  )
}
