import { act, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { apiUrl } from '@/test/integration/handlers'
import { renderRoute, signInAs, TEST_PROFILE } from '@/test/integration/render-route'
import { server } from '@/test/integration/server'

const SENTENCE_START = "Lately, I’ve been reading…"

// Records the profile the form sends. Once saved, the profile gate sees it, as the real server would.
function recordProfile() {
  const writes: { profile?: unknown; count: number } = { count: 0 }

  server.use(
    http.post(apiUrl('/api/profiles'), async ({ request }) => {
      writes.count += 1
      writes.profile = await request.json()
      const saved = { ...TEST_PROFILE, ...(writes.profile as object) }
      server.use(http.get(apiUrl('/api/profiles/me'), () => HttpResponse.json(saved)))
      return HttpResponse.json(saved, { status: 201 })
    }),
  )

  return writes
}

async function openOnboarding() {
  signInAs({ profile: false })
  const router = renderRoute('/onboarding')
  await screen.findByRole('heading', { name: SENTENCE_START })
  return router
}

function genre(name: string) {
  return screen.getByRole('button', { name })
}

describe('Onboarding (integration)', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('sends a signed-in reader without a profile from Home to onboarding', async () => {
    signInAs({ profile: false })

    const router = renderRoute('/home')

    expect(await screen.findByRole('heading', { name: SENTENCE_START })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/onboarding')
  })

  it('sends a reader who has a profile home', async () => {
    signInAs()

    const router = renderRoute('/onboarding')

    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/home'))
  })

  it('sends a signed-out visitor to sign-in', async () => {
    const router = renderRoute('/onboarding')

    expect(await screen.findByRole('button', { name: 'Sign in' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/sign-in')
  })

  it('greets the reader by first name and starts with Messy recaps', async () => {
    await openOnboarding()

    expect(await screen.findByText('Hi Ada, finish this sentence for us.')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: SENTENCE_START })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'Messy' })).toBeChecked()
    expect(genre('Romance')).toHaveAttribute('aria-pressed', 'false')
  })

  it('keeps Continue disabled until a genre is picked', async () => {
    const user = userEvent.setup()
    await openOnboarding()
    const continueButton = screen.getByRole('button', { name: 'Continue' })

    expect(continueButton).toBeDisabled()

    await user.click(genre('Fantasy'))
    expect(genre('Fantasy')).toHaveAttribute('aria-pressed', 'true')
    expect(continueButton).toBeEnabled()

    await user.click(genre('Fantasy'))
    expect(continueButton).toBeDisabled()
  })

  it('saves the genres and recap style, shows the welcome, then lands on Add book', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const writes = recordProfile()
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    const router = await openOnboarding()

    await user.click(genre('Romance'))
    await user.click(genre('Big ideas'))
    await user.click(screen.getByRole('radio', { name: 'Thoughtful' }))
    await user.click(screen.getByRole('button', { name: 'Continue' }))

    expect(await screen.findByRole('heading', { name: "You're in, Ada." })).toBeInTheDocument()
    expect(writes.profile).toEqual({ genres: ['romance', 'big-ideas'], recapStyle: 'thoughtful' })
    expect(router.state.location.pathname).toBe('/onboarding')

    await act(() => vi.advanceTimersByTimeAsync(2500))

    expect(await screen.findByRole('heading', { name: 'What are we gisting about?' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/add-book')
  })

  it('keeps the choices on screen when saving fails', async () => {
    server.use(http.post(apiUrl('/api/profiles'), () => HttpResponse.json({ message: 'Boom', statusCode: 500 }, { status: 500 })))
    const user = userEvent.setup()
    const router = await openOnboarding()

    await user.click(genre('Memoir'))
    await user.click(screen.getByRole('button', { name: 'Continue' }))

    expect(await screen.findByText('We could not save your preferences. Try again.')).toBeInTheDocument()
    expect(genre('Memoir')).toHaveAttribute('aria-pressed', 'true')
    expect(router.state.location.pathname).toBe('/onboarding')
  })

  it('goes on to Add book when the profile was already created, for example in another tab', async () => {
    server.use(
      http.post(apiUrl('/api/profiles'), () => {
        signInAs()
        return HttpResponse.json({ message: 'Profile already exists', statusCode: 409 }, { status: 409 })
      }),
    )

    const user = userEvent.setup()
    const router = await openOnboarding()

    await user.click(genre('Thrillers'))
    await user.click(screen.getByRole('button', { name: 'Continue' }))

    expect(await screen.findByRole('heading', { name: 'What are we gisting about?' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/add-book')
  })
})
