import type { NavItemConfig } from '@gist/contracts'
import { NavLink } from 'react-router'
import { NAV_ICON_COMPONENTS } from './app-frame.constants'

// A row in the laptop navigation.
export function NavItem({ item }: { item: NavItemConfig }) {
  const Icon = NAV_ICON_COMPONENTS[item.icon]

  return (
    <NavLink
      to={item.path}
      end={item.end}
      className="group/nav flex h-control-lg items-center gap-2.5 rounded-md px-2.5 text-ui-strong text-foreground outline-none hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring aria-[current=page]:bg-secondary aria-[current=page]:text-ui-current"
    >
      <Icon aria-hidden="true" className="size-4.5 shrink-0 text-muted-foreground group-aria-[current=page]/nav:text-foreground" />
      <span className="truncate">{item.label}</span>
    </NavLink>
  )
}

// A tab in the phone tab bar: the icon above its label. The current tab's icon is filled.
export function TabItem({ item }: { item: NavItemConfig }) {
  const Icon = NAV_ICON_COMPONENTS[item.icon]

  return (
    <NavLink
      to={item.path}
      end={item.end}
      className="flex h-14 min-w-0 flex-col items-center justify-center gap-1 rounded-md text-nav-label text-muted-foreground outline-none focus-visible:outline-2 focus-visible:outline-ring aria-[current=page]:text-nav-label-current aria-[current=page]:text-foreground"
    >
      {({ isActive }) => (
        <>
          <Icon aria-hidden="true" weight={isActive ? 'fill' : 'regular'} className="size-5.5 shrink-0" />
          <span className="max-w-full truncate">{item.label}</span>
        </>
      )}
    </NavLink>
  )
}
