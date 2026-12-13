import type { ComponentProps } from 'react'
import { Meter } from '@/components/ui/meter'

// Finished chapters over all of them; 0% until recaps let a reader finish one.
export function BookProgress({
  finishedCount,
  chapterCount,
  size,
  className,
}: {
  finishedCount: number
  chapterCount: number
  size?: ComponentProps<typeof Meter>['size']
  className?: string
}) {
  return (
    <Meter
      track="line"
      size={size}
      min={0}
      max={Math.max(chapterCount, 1)}
      value={finishedCount}
      aria-label={`${finishedCount} of ${chapterCount} chapters finished`}
      className={className}
    />
  )
}
