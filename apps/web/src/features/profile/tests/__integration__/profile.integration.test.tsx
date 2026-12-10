import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { apiUrl } from '@/test/integration/handlers'
import { renderRoute, signInAs, TEST_PROFILE, TEST_USER } from '@/test/integration/render-route'
import { server } from '@/test/integration/server'

describe('Profile (integration)', () => {
  it('sends a user without a profile to onboarding', async () => {
    signInAs({ profile: false })

    const router = renderRoute('/profile')

    expect(await screen.findByRole('heading', { name: 'Set up your profile' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/onboarding')
  })

  it('shows the account and the onboarding answers, read-only', async () => {
    signInAs()
    renderRoute('/profile')

    const account = within(await screen.findByRole('region', { name: 'Account' }))
    expect(await account.findByText('Ada Obi')).toBeInTheDocument()
    expect(account.getByText('ada@example.com')).toBeInTheDocument()

    const answers = within(screen.getByRole('region', { name: 'Your profile' }))
    expect(await answers.findByText('Product designer')).toBeInTheDocument()
    expect(answers.getByText('Experienced')).toBeInTheDocument()
    expect(answers.getByText('Plan my week.')).toBeInTheDocument()
    expect(answers.getByText('brief.pdf')).toBeInTheDocument()
    expect(answers.queryByRole('textbox')).not.toBeInTheDocument()
  })

  it('shows a dash for an unanswered optional question', async () => {
    signInAs()
    const { goals: _goals, ...answers } = TEST_PROFILE.answers
    server.use(http.get(apiUrl('/api/profiles/me'), () => HttpResponse.json({ ...TEST_PROFILE, answers })))

    renderRoute('/profile')

    const region = within(await screen.findByRole('region', { name: 'Your profile' }))
    expect(await region.findByText('–')).toBeInTheDocument()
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
    await screen.findByText('Product designer')
    await screen.findByText('ada@example.com')

    expect(calls.sort()).toEqual(['profile', 'user'])
  })

  it('is reachable from the sidebar', async () => {
    signInAs()
    const router = renderRoute('/home')

    await userEvent.click(await screen.findByRole('link', { name: 'Profile' }))

    expect(await screen.findByRole('heading', { name: 'Profile', level: 1 })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/profile')
  })
})
