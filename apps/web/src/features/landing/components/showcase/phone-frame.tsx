import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

// A phone holding a 390 × 844 app screen, shrunk by --phone-scale. The screen is a picture: hidden from
// screen readers and out of the tab order. Position it with className.
export function PhoneFrame({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div aria-hidden="true" inert className={cn('absolute left-1/2 -translate-x-1/2 rounded-device bg-device p-2 shadow-device', className)}>
      <div className="h-[calc(844px*var(--phone-scale))] w-[calc(390px*var(--phone-scale))] overflow-hidden rounded-device-screen">
        <div className="h-211 w-97.5 origin-top-left scale-(--phone-scale)">{children}</div>
      </div>
    </div>
  )
}
