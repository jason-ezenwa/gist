import { NAV_ITEMS } from '@gist/contracts'
import { Wordmark } from '@/components/brand/wordmark'
import { PATHS } from '@/lib/auth/auth.constants'
import { AccountCard } from './account-card'
import { NavItem } from './nav-item'

// The You page is reached from the account card at the foot instead.
const LAPTOP_NAV_ITEMS = NAV_ITEMS.filter((item) => item.path !== PATHS.profile)

// The laptop navigation, from md up, down the left of the page. Phones get all four tabs in the TabBar.
export function AppNav() {
  return (
    <aside className="sticky top-0 hidden h-svh w-60 shrink-0 flex-col gap-6 border-r border-border px-3 pt-5 pb-3 md:flex">
      <div className="px-2.5">
        <Wordmark />
      </div>
      <nav aria-label="Main" className="flex flex-col gap-0.5">
        {LAPTOP_NAV_ITEMS.map((item) => (
          <NavItem key={item.path} item={item} />
        ))}
      </nav>
      <AccountCard />
    </aside>
  )
}
