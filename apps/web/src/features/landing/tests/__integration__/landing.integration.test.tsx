import { screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { APP_CONFIG } from '@agent-app/contracts'
import { apiUrl } from '@/test/integration/handlers'
import { renderRoute, signInAs } from '@/test/integration/render-route'
import { server } from '@/test/integration/server'

describe('Landing (integration)', () => {
  it('shows a signed-out visitor the landing page, with sign-up and sign-in', async () => {
    const router = renderRoute('/')

    expect(await screen.findByRole('heading', { level: 1, name: `${APP_CONFIG.tagline}.` })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/')
    expect(screen.getByRole('link', { name: 'Get started' })).toHaveAttribute('href', '/sign-up')
    for (const link of screen.getAllByRole('link', { name: 'Sign in' })) {
      expect(link).toHaveAttribute('href', '/sign-in')
    }
  })

  it('sends a signed-in user on to home', async () => {
    signInAs()
    const router = renderRoute('/')

    expect(await screen.findByRole('heading', { name: 'New session' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/home')
  })

  it('still shows the landing page when the API cannot be reached', async () => {
    server.use(http.get(apiUrl('/api/auth/get-session'), () => HttpResponse.error()))
    const router = renderRoute('/')

    expect(await screen.findByRole('heading', { level: 1, name: `${APP_CONFIG.tagline}.` })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/')
  })
})
