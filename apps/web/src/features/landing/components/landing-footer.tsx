import { Wordmark } from '@/components/brand/wordmark'
import { PaintingCredit } from './painted-backdrop'

// One slim row under the painting: the wordmark, and the credit for the painting on screen.
export function LandingFooter() {
  return (
    <footer className="mx-auto flex max-w-320 flex-col gap-2 px-6 pt-5 pb-8 md:flex-row md:items-center md:justify-between md:gap-6 md:px-10 md:py-6">
      <Wordmark />
      <PaintingCredit />
    </footer>
  )
}
