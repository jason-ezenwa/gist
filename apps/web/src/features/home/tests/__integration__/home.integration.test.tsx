import { NAV_ITEMS } from '@gist/contracts'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { http, HttpResponse } from 'msw'
import { apiUrl } from '@/test/integration/handlers'
import { renderRoute, signInAs } from '@/test/integration/render-route'
import { server } from '@/test/integration/server'

// The laptop navigation and the phone tab bar are both in the page; CSS shows one of them per screen size.
async function findMainNavs() {
  const navs = await screen.findAllByRole('navigation', { name: 'Main' })
  expect(navs).toHaveLength(2)
  return navs.map((nav) => within(nav))
}

describe('Home (integration)', () => {
  it('sends a signed-out visitor to sign-in', async () => {
    const router = renderRoute('/home')

    expect(await screen.findByRole('button', { name: 'Sign in' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/sign-in')
  })

  it('links all four tabs in the tab bar, and the laptop nav reaches You through the account card', async () => {
    signInAs()
    renderRoute('/home')
    const [laptopNav, tabBar] = await findMainNavs()

    for (const item of NAV_ITEMS) {
      expect(tabBar.getByRole('link', { name: item.label })).toHaveAttribute('href', item.path)
    }

    for (const item of NAV_ITEMS.filter((navItem) => navItem.path !== '/profile')) {
      expect(laptopNav.getByRole('link', { name: item.label })).toHaveAttribute('href', item.path)
    }
    expect(laptopNav.queryByRole('link', { name: 'You' })).not.toBeInTheDocument()
    expect(await screen.findByRole('link', { name: 'Ada' })).toHaveAttribute('href', '/profile')
  })

  it('marks the current tab, and moves the mark when another tab is opened', async () => {
    signInAs()
    const router = renderRoute('/home')
    const [shelf, chats] = NAV_ITEMS

    for (const nav of await findMainNavs()) {
      expect(nav.getByRole('link', { name: shelf.label })).toHaveAttribute('aria-current', 'page')
      expect(nav.getByRole('link', { name: chats.label })).not.toHaveAttribute('aria-current')
    }

    const [, tabBar] = await findMainNavs()
    await userEvent.click(tabBar.getByRole('link', { name: chats.label }))

    await waitFor(() => expect(router.state.location.pathname).toBe(chats.path))
    for (const nav of await findMainNavs()) {
      expect(nav.getByRole('link', { name: chats.label })).toHaveAttribute('aria-current', 'page')
      expect(nav.getByRole('link', { name: shelf.label })).not.toHaveAttribute('aria-current')
    }
  })

  it('signs the reader out from the laptop account card', async () => {
    signInAs()
    server.use(
      http.post(apiUrl('/api/auth/sign-out'), () => {
        server.use(http.get(apiUrl('/api/auth/get-session'), () => HttpResponse.json(null)))
        return HttpResponse.json({ success: true })
      }),
    )
    const router = renderRoute('/home')

    await userEvent.click(await screen.findByRole('button', { name: 'Sign out' }))

    await waitFor(() => expect(router.state.location.pathname).toBe('/sign-in'))
  })
})
