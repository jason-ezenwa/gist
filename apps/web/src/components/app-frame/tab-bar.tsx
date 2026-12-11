import { NAV_ITEMS } from '@gist/contracts'
import { TabItem } from './nav-item'

// The phone tab bar, below md. It sits in the page's flow and sticks to the bottom of the screen, so it
// never covers the end of a page; its height is --tab-bar-height, set by AppFrame.
export function TabBar() {
  return (
    <nav
      aria-label="Main"
      className="sticky bottom-0 z-10 grid h-(--tab-bar-height) shrink-0 grid-cols-4 border-t border-border bg-background px-2 pt-2 pb-(--tab-bar-inset) md:hidden"
    >
      {NAV_ITEMS.map((item) => (
        <TabItem key={item.path} item={item} />
      ))}
    </nav>
  )
}
