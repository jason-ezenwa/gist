import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { apiUrl } from '@/test/integration/handlers'
import { renderRoute, signInAs, TEST_PROFILE, TEST_USER } from '@/test/integration/render-route'
import { server } from '@/test/integration/server'

// Answers the edit as the server would, and remembers what was sent.
function recordEdits() {
  const edits: unknown[] = []

  server.use(
    http.patch(apiUrl('/api/profiles/me'), async ({ request }) => {
      const body = (await request.json()) as object
      edits.push(body)
      return HttpResponse.json({ ...TEST_PROFILE, ...body, updatedAt: '2026-02-01T00:00:00.000Z' })
    }),
  )

  return edits
}

async function openPreferences() {
  signInAs()
  renderRoute('/profile')
  return within(await screen.findByRole('region', { name: 'Reading preferences' }))
}

describe('Profile (integration)', () => {
  it('sends a reader without a profile to onboarding', async () => {
    signInAs({ profile: false })

    const router = renderRoute('/profile')

    expect(await screen.findByRole('heading', { name: "Lately, I’ve been reading…" })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/onboarding')
  })

  it('shows who is signed in, their recap style and both reading preferences', async () => {
    const preferences = await openPreferences()

    const account = within(await screen.findByRole('region', { name: 'Ada Obi' }))
    expect(account.getByRole('heading', { name: 'Ada Obi' })).toBeInTheDocument()
    expect(account.getByText('ada@example.com')).toBeInTheDocument()
    expect(account.getByText('Messy recaps')).toBeInTheDocument()

    expect(await preferences.findByRole('button', { name: /Genres\s*Romance, Mysteries/ })).toBeInTheDocument()
    expect(preferences.getByRole('button', { name: /Recap style\s*Messy/ })).toBeInTheDocument()
  })

  it('edits both preferences and shows the new values', async () => {
    const edits = recordEdits()
    const user = userEvent.setup()
    const preferences = await openPreferences()

    await user.click(await preferences.findByRole('button', { name: /Genres/ }))
    const dialog = within(await screen.findByRole('dialog', { name: 'Reading preferences' }))
    await user.click(dialog.getByRole('button', { name: 'Mysteries' }))
    await user.click(dialog.getByRole('button', { name: 'Memoir' }))
    await user.click(dialog.getByRole('radio', { name: 'Brief' }))
    await user.click(dialog.getByRole('button', { name: 'Save' }))

    expect(await preferences.findByRole('button', { name: /Genres\s*Romance, Memoir/ })).toBeInTheDocument()
    expect(preferences.getByRole('button', { name: /Recap style\s*Brief/ })).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(edits).toEqual([{ genres: ['romance', 'memoir'], recapStyle: 'brief' }])
  })

  it('sends only the preference that changed', async () => {
    const edits = recordEdits()
    const user = userEvent.setup()
    const preferences = await openPreferences()

    await user.click(await preferences.findByRole('button', { name: /Recap style/ }))
    const dialog = within(await screen.findByRole('dialog', { name: 'Reading preferences' }))
    await user.click(dialog.getByRole('radio', { name: 'Thoughtful' }))
    await user.click(dialog.getByRole('button', { name: 'Save' }))

    expect(await preferences.findByRole('button', { name: /Recap style\s*Thoughtful/ })).toBeInTheDocument()
    expect(edits).toEqual([{ recapStyle: 'thoughtful' }])
  })

  it('keeps the dialog open with an error when saving fails', async () => {
    server.use(http.patch(apiUrl('/api/profiles/me'), () => HttpResponse.json({ message: 'Boom', statusCode: 500 }, { status: 500 })))
    const user = userEvent.setup()
    const preferences = await openPreferences()

    await user.click(await preferences.findByRole('button', { name: /Recap style/ }))
    const dialog = within(await screen.findByRole('dialog', { name: 'Reading preferences' }))
    await user.click(dialog.getByRole('radio', { name: 'Brief' }))
    await user.click(dialog.getByRole('button', { name: 'Save' }))

    expect(await dialog.findByText('We could not save your preferences. Try again.')).toBeInTheDocument()
    expect(preferences.getByRole('button', { name: /Recap style\s*Messy/, hidden: true })).toBeInTheDocument()
  })

  it('fetches each endpoint once, reusing the profile the gate loaded', async () => {
    const calls: string[] = []
    signInAs()

    server.use(
      http.get(apiUrl('/api/profiles/me'), () => {
        calls.push('profile')
        return HttpResponse.json(TEST_PROFILE)
      }),
      http.get(apiUrl('/api/users/me'), () => {
        calls.push('user')
        return HttpResponse.json(TEST_USER)
      }),
    )

    renderRoute('/profile')
    await screen.findByRole('button', { name: /Recap style\s*Messy/ })
    await screen.findByText('ada@example.com')

    expect(calls.sort()).toEqual(['profile', 'user'])
  })

  it('signs the reader out', async () => {
    const user = userEvent.setup()
    signInAs()
    server.use(
      http.post(apiUrl('/api/auth/sign-out'), () => {
        server.use(http.get(apiUrl('/api/auth/get-session'), () => HttpResponse.json(null)))
        return HttpResponse.json({ success: true })
      }),
    )
    const router = renderRoute('/profile')

    const account = within(await screen.findByRole('region', { name: 'Account' }))
    await user.click(account.getByRole('button', { name: 'Sign out' }))

    expect(await screen.findByRole('button', { name: 'Sign in' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/sign-in')
  })

  it('is reachable from the You tab', async () => {
    signInAs()
    const router = renderRoute('/home')

    const nav = within((await screen.findAllByRole('navigation', { name: 'Main' })).at(-1) as HTMLElement)
    await userEvent.click(nav.getByRole('link', { name: 'You' }))

    expect(await screen.findByRole('heading', { name: 'You', level: 1 })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/profile')
  })
})
