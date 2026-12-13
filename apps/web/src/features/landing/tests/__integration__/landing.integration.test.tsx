import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderRoute } from '@/test/integration/render-route'

const HEADLINE = 'Your book club, in your pocket.'

describe('Landing (integration)', () => {
  it('shows the landing page, with sign-up and sign-in', async () => {
    const router = renderRoute('/')

    expect(await screen.findByRole('heading', { level: 1, name: HEADLINE })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/')
    for (const name of ['Get started', 'Add your first book']) {
      for (const link of screen.getAllByRole('link', { name })) {
        expect(link).toHaveAttribute('href', '/sign-up')
      }
    }
    for (const link of screen.getAllByRole('link', { name: 'Sign in' })) {
      expect(link).toHaveAttribute('href', '/sign-in')
    }
  })
})
