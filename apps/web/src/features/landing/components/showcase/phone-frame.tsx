import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

// A 390 × 844 app screen with a phone's rounded corners and no body around it, shrunk by --phone-scale. The
// screen is a picture: hidden from screen readers and out of the tab order. It centres itself in the flow.
export function PhoneFrame({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div
      aria-hidden="true"
      inert
      className={cn(
        'mx-auto h-[calc(844px*var(--phone-scale))] w-[calc(390px*var(--phone-scale))] overflow-hidden rounded-device shadow-device',
        className,
      )}
    >
      <div className="h-211 w-97.5 origin-top-left scale-(--phone-scale)">{children}</div>
    </div>
  )
}
