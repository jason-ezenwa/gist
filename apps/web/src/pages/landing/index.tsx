import { LandingFooter } from '@/features/landing/components/landing-footer'
import { LandingHero } from '@/features/landing/components/landing-hero'

export function LandingPage() {
  return (
    <main className="min-h-svh overflow-x-clip bg-background">
      <LandingHero />
      <LandingFooter />
    </main>
  )
}
