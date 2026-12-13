import { LANDING_COPY } from '../landing.constants'
import { PhoneFrame } from './showcase/phone-frame'
import { RecapScreen } from './showcase/recap-screen'
import { ShowcasePanel } from './showcase/showcase-panel'

// A chapter's recap as the cast's group chat. From md, the phone sits left of the heading.
export function LandingRecaps() {
  return (
    <section
      aria-labelledby="landing-recaps"
      className="flex flex-col gap-6 pt-16 md:grid md:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] md:items-center md:gap-16 md:pt-0 md:pb-24"
    >
      <h2 id="landing-recaps" className="px-6 text-section md:px-0">
        {LANDING_COPY.recapsHeading}
      </h2>
      <ShowcasePanel tone="peach" className="mx-4 h-110 [--phone-scale:0.66] md:order-first md:mx-0 md:h-130 md:[--phone-scale:0.72]">
        <PhoneFrame className="top-10 md:top-14">
          <RecapScreen />
        </PhoneFrame>
      </ShowcasePanel>
    </section>
  )
}
