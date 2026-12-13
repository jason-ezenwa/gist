import { cva } from 'class-variance-authority'
import { cn } from '@/lib/utils'
import { DEMO_CAST, type DemoCastMember } from '../../landing.constants'

// One character keeps the lime, as the design system allows.
const castAvatarVariants = cva('flex shrink-0 items-center justify-center rounded-full text-caption', {
  variants: {
    member: {
      margaret: 'bg-secondary text-secondary-foreground',
      celia: 'bg-brand text-brand-foreground',
      ashby: 'bg-card text-foreground',
      dowager: 'bg-primary text-primary-foreground',
    } satisfies Record<DemoCastMember, string>,
    size: {
      xs: 'size-6',
      sm: 'size-7',
    },
  },
})

// A recap character's initial in a circle.
export function CastAvatar({ member, size, className }: { member: DemoCastMember; size: 'xs' | 'sm'; className?: string }) {
  return <span className={cn(castAvatarVariants({ member, size }), className)}>{DEMO_CAST[member].initial}</span>
}
