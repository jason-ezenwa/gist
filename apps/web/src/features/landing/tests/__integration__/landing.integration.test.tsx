import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { WAITLIST_URL } from '@/lib/auth/auth.constants'
import { renderRoute } from '@/test/integration/render-route'

const HEADLINE = 'Your book club, in your pocket.'

describe('Landing (integration)', () => {
  it('shows the landing page, with the waitlist and sign-in', async () => {
    const router = renderRoute('/')

    expect(await screen.findByRole('heading', { level: 1, name: HEADLINE })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/')
    for (const link of screen.getAllByRole('link', { name: 'Join the waitlist' })) {
      expect(link).toHaveAttribute('href', WAITLIST_URL)
    }
    for (const link of screen.getAllByRole('link', { name: 'Sign in' })) {
      expect(link).toHaveAttribute('href', '/sign-in')
    }
  })
})
