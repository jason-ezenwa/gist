import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

// A chat page: the page header over a body that fills the rest of the screen, above the phone tab bar,
// so the composer stays in view. AppFrame sets --tab-bar-height.
function SessionFrame({ className, ...props }: ComponentProps<'div'>) {
  return <div data-slot="session-frame" className={cn('flex h-[calc(100svh-var(--tab-bar-height,0px))] flex-col', className)} {...props} />
}

// The chat, with the recap beside it on wide screens.
function SessionBody({ className, ...props }: ComponentProps<'div'>) {
  return <div data-slot="session-body" className={cn('flex min-h-0 flex-1', className)} {...props} />
}

// The chapter's recap in a column beside the chat on wide screens.
function SessionAside({ className, ...props }: ComponentProps<'aside'>) {
  return <aside data-slot="session-aside" className={cn('flex w-95 shrink-0 flex-col border-l border-border-soft bg-background', className)} {...props} />
}

export { SessionFrame, SessionBody, SessionAside }
