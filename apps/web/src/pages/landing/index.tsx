import { LandingClosing } from '@/features/landing/components/landing-closing'
import { LandingHeader } from '@/features/landing/components/landing-header'
import { LandingHero } from '@/features/landing/components/landing-hero'
import { LandingRecaps } from '@/features/landing/components/landing-recaps'

export function LandingPage() {
  return (
    <main className="min-h-svh overflow-x-clip bg-background">
      <div className="mx-auto w-full max-w-300 md:px-10">
        <LandingHeader />
        <LandingHero />
        <LandingRecaps />
        <LandingClosing />
      </div>
    </main>
  )
}
