import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const stickerVariants = cva(
  'absolute rounded-bubble px-3.5 py-2.5 text-sticker whitespace-nowrap text-foreground shadow-sticker md:px-4.5 md:py-3',
  {
    variants: {
      tone: {
        paper: 'bg-sticker',
        lime: 'bg-brand text-brand-foreground',
      },
    },
  }
)

// A line from the group chat, stuck over a panel's edge. Position and tilt it with className.
export function ChatSticker({ tone, className, children }: VariantProps<typeof stickerVariants> & { className?: string; children: string }) {
  return (
    <span aria-hidden="true" className={cn(stickerVariants({ tone }), className)}>
      {children}
    </span>
  )
}
