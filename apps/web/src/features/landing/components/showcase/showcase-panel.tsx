import { cva, type VariantProps } from 'class-variance-authority'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

const panelVariants = cva('relative overflow-hidden rounded-showcase md:rounded-showcase-lg', {
  variants: {
    tone: {
      pebble: 'bg-showcase',
      peach: 'bg-showcase-warm',
    },
  },
})

// A rounded, tinted panel that crops the phone standing in it.
export function ShowcasePanel({
  tone,
  className,
  children,
}: VariantProps<typeof panelVariants> & { className?: string; children: ReactNode }) {
  return <div className={cn(panelVariants({ tone }), className)}>{children}</div>
}
