import { Outlet } from 'react-router'
import { AppNav } from './app-nav'
import { TabBar } from './tab-bar'

// The page above the tab bar on phones, beside the laptop navigation from md up. --tab-bar-height (top border
// and padding, 56px tabs, then --tab-bar-inset; 0 from md up) lets a screen-high page such as a session leave room.
export function AppFrame() {
  return (
    <div className="flex min-h-svh flex-col bg-background [--tab-bar-inset:max(1.5rem,env(safe-area-inset-bottom))] [--tab-bar-height:calc(4.0625rem+var(--tab-bar-inset))] md:flex-row md:[--tab-bar-height:0px]">
      <AppNav />
      <main className="flex min-w-0 flex-1 flex-col">
        <Outlet />
      </main>
      <TabBar />
    </div>
  )
}
