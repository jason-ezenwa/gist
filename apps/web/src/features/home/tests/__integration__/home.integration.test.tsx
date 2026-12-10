import { NAV_ITEMS } from '@agent-app/contracts'
import { cleanup, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { afterEach, describe, expect, it } from 'vitest'
import { apiUrl } from '@/test/integration/handlers'
import { renderRoute, signInAs } from '@/test/integration/render-route'
import { server } from '@/test/integration/server'

describe('Home (integration)', () => {
  afterEach(() => {
    window.localStorage.clear()
  })

  it('sends a signed-out visitor to sign-in', async () => {
    const router = renderRoute('/home')

    expect(await screen.findByRole('button', { name: 'Sign in' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/sign-in')
  })

  it('shows who is signed in, in the account menu', async () => {
    signInAs()

    renderRoute('/home')
    await screen.findByText('Ada Obi')
    await userEvent.click(screen.getByRole('button', { name: 'Account' }))

    const menu = within(await screen.findByRole('menu'))
    expect(menu.getByText('Ada Obi')).toBeInTheDocument()
    expect(menu.getByText('ada@example.com')).toBeInTheDocument()
  })

  it('signs out and returns to sign-in', async () => {
    signInAs()
    server.use(
      http.post(apiUrl('/api/auth/sign-out'), () => {
        server.use(http.get(apiUrl('/api/auth/get-session'), () => HttpResponse.json(null)))
        return HttpResponse.json({ success: true })
      }),
    )
    const router = renderRoute('/home')

    await userEvent.click(await screen.findByRole('button', { name: 'Account' }))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Sign out' }))

    expect(await screen.findByRole('button', { name: 'Sign in' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/sign-in')
  })

  it('opens the menu from the page header and closes it on navigation', async () => {
    signInAs()
    const router = renderRoute('/home')

    await userEvent.click(await screen.findByRole('button', { name: 'Open menu' }))
    await userEvent.click(within(await screen.findByRole('dialog', { name: 'Menu' })).getByRole('link', { name: 'Profile' }))

    expect(await screen.findByRole('heading', { name: 'Profile', level: 1 })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/profile')
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Menu' })).not.toBeInTheDocument())
  })

  it('lists every nav item from the app config in the sidebar', async () => {
    signInAs()
    renderRoute('/home')

    const nav = within(await screen.findByRole('navigation', { name: 'Main' }))
    for (const item of NAV_ITEMS) {
      expect(nav.getByRole('link', { name: item.label })).toHaveAttribute('href', item.path)
    }
  })

  it('hides the sidebar and keeps it hidden on the next visit', async () => {
    signInAs()
    renderRoute('/home')

    await userEvent.click(await screen.findByRole('button', { name: 'Hide sidebar' }))

    expect(screen.queryByRole('complementary', { name: 'Sidebar' })).not.toBeInTheDocument()

    cleanup()
    renderRoute('/home')

    expect(await screen.findByRole('button', { name: 'Show sidebar' })).toBeInTheDocument()
    expect(screen.queryByRole('complementary', { name: 'Sidebar' })).not.toBeInTheDocument()
  })
})
