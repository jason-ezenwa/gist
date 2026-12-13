import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { DEMO_ADDRESS } from '../../landing.constants'

// A browser window holding a 1440 × 900 app screen, shrunk by --browser-scale. Like the phone, the screen is
// a picture: hidden from screen readers and out of the tab order.
export function BrowserFrame({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div aria-hidden="true" inert className={cn('overflow-hidden rounded-browser bg-card shadow-browser', className)}>
      <div className="flex h-10 items-center gap-2 border-b border-border px-4">
        <span className="size-2.5 rounded-full bg-border" />
        <span className="size-2.5 rounded-full bg-border" />
        <span className="size-2.5 rounded-full bg-border" />
        <span className="mx-auto flex h-6 items-center rounded-md bg-background px-4 text-caption text-muted-foreground">{DEMO_ADDRESS}</span>
        <span className="w-11.5" />
      </div>
      <div className="h-[calc(900px*var(--browser-scale))] w-[calc(1440px*var(--browser-scale))] overflow-hidden">
        <div className="h-225 w-360 origin-top-left scale-(--browser-scale)">{children}</div>
      </div>
    </div>
  )
}
