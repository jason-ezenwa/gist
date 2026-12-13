import { EyeIcon } from '@phosphor-icons/react/dist/csr/Eye'
import { FireIcon } from '@phosphor-icons/react/dist/csr/Fire'
import { cva } from 'class-variance-authority'
import { cn } from '@/lib/utils'
import { DEMO_CAST, DEMO_RECAP, type DemoCastMember } from '../../landing.constants'
import { PhoneAction, PhoneScreen } from './phone-screen'

// One character keeps the lime, as the design system allows.
const castAvatarVariants = cva('flex shrink-0 items-center justify-center rounded-full text-small-strong', {
  variants: {
    member: {
      margaret: 'bg-secondary text-secondary-foreground',
      celia: 'bg-brand text-brand-foreground',
      dowager: 'bg-primary text-primary-foreground',
    } satisfies Record<DemoCastMember, string>,
    size: {
      sm: 'size-7',
      default: 'size-8',
    },
  },
  defaultVariants: { size: 'default' },
})

function CastAvatar({ member, size, className }: { member: DemoCastMember; size?: 'sm' | 'default'; className?: string }) {
  return <span className={cn(castAvatarVariants({ member, size }), className)}>{DEMO_CAST[member].initial}</span>
}

const EVENT_ICONS = { fire: FireIcon, eye: EyeIcon }

// A chapter's recap: the cast's group chat about it, with "Join the chat" below.
export function RecapScreen() {
  return (
    <PhoneScreen
      title={DEMO_RECAP.heading}
      actions={
        <span className="flex pr-2">
          <CastAvatar member="margaret" size="sm" />
          <CastAvatar member="celia" size="sm" className="-ml-2" />
          <CastAvatar member="dowager" size="sm" className="-ml-2" />
        </span>
      }
    >
      <div className="flex grow flex-col gap-4 overflow-hidden px-6 pt-2 pb-6">
        {DEMO_RECAP.messages.map((message) => {
          if (message.kind === 'event') {
            const Icon = EVENT_ICONS[message.icon]
            return (
              <p key={message.text} className="flex items-center gap-2 self-center text-small text-muted-foreground">
                <Icon className="size-4" />
                {message.text}
              </p>
            )
          }
          return (
            <div key={message.text} className="flex items-end gap-2">
              <CastAvatar member={message.from} />
              <div className="flex max-w-68 flex-col gap-1">
                <span className="pl-3 text-small-strong text-muted-foreground">{DEMO_CAST[message.from].name}</span>
                <span className="rounded-bubble rounded-bl-tag border border-border bg-card px-3.5 py-2.5 text-reading">{message.text}</span>
              </div>
            </div>
          )
        })}
      </div>
      <div className="border-t border-border px-6 pt-3 pb-4">
        <PhoneAction>Join the chat</PhoneAction>
      </div>
    </PhoneScreen>
  )
}
