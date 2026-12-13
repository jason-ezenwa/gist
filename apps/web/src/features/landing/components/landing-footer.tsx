import { Wordmark } from '@/components/brand/wordmark'

export function LandingFooter() {
  return (
    <div className="mx-auto max-w-320 md:px-10">
      <footer className="mt-12 flex items-center border-t border-border px-6 pt-6 pb-10 md:mt-16 md:px-0 md:pt-8 md:pb-12">
        <Wordmark />
      </footer>
    </div>
  )
}
