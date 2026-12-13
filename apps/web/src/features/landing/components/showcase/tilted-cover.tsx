import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

// A book cover leaning behind a phone. Position, size and tilt it with className.
export function TiltedCover({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div aria-hidden="true" className={cn('absolute overflow-hidden rounded-tag shadow-tilted', className)}>
      {children}
    </div>
  )
}
