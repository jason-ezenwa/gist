import { NAV_ITEMS } from '@gist/contracts'
import { ArrowLeftIcon } from '@phosphor-icons/react/dist/csr/ArrowLeft'
import type { ReactNode } from 'react'
import { NAV_ICON_COMPONENTS } from '@/components/app-frame/app-frame.constants'
import { PhoneStatusBar } from './phone-status-bar'

// A signed-in phone screen, drawn at 390 × 844: the status bar, the top bar of a pushed screen, the page,
// and the tab bar with Shelf current. Breakpoints never apply here, as it is always a phone, whatever the window.
export function PhoneScreen({ title, actions, children }: { title: string; actions: ReactNode; children: ReactNode }) {
  return (
    <div className="flex size-full flex-col overflow-hidden bg-background text-foreground">
      <PhoneStatusBar />
      <div className="flex h-14 shrink-0 items-center gap-1 px-1.5">
        <span className="flex size-11 shrink-0 items-center justify-center">
          <ArrowLeftIcon className="size-5" />
        </span>
        <p className="min-w-0 flex-auto truncate text-center text-ui-strong">{title}</p>
        <span className="flex min-w-11 items-center justify-end">{actions}</span>
      </div>
      <div className="flex min-h-0 flex-auto flex-col overflow-hidden">{children}</div>
      <div className="grid shrink-0 grid-cols-4 border-t border-border bg-background px-2 pt-2 pb-6">
        {NAV_ITEMS.map((item, index) => {
          const Icon = NAV_ICON_COMPONENTS[item.icon]
          const current = index === 0
          return (
            <span
              key={item.path}
              className={
                current
                  ? 'flex h-14 flex-col items-center justify-center gap-1 text-nav-label-current text-foreground'
                  : 'flex h-14 flex-col items-center justify-center gap-1 text-nav-label text-muted-foreground'
              }
            >
              <Icon weight={current ? 'fill' : 'regular'} className="size-5.5" />
              {item.label}
            </span>
          )
        })}
      </div>
    </div>
  )
}

// The main action at the foot of a phone screen, as the xl Button draws it on a phone.
export function PhoneAction({ children }: { children: string }) {
  return (
    <span className="flex h-12 items-center justify-center rounded-touch bg-primary px-5 text-reading-strong text-primary-foreground">
      {children}
    </span>
  )
}
