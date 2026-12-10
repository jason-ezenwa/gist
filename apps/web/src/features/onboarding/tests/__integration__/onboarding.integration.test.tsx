import { act, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { apiUrl } from '@/test/integration/handlers'
import { renderRoute, signInAs, TEST_PROFILE } from '@/test/integration/render-route'
import { server } from '@/test/integration/server'

const PDF = 'application/pdf'
const MB = 1024 * 1024
const UPLOAD_KEY = 'V1StGXR8_Z5jdHi6B-myT.pdf'

function contextFile({ name = 'brief.pdf', type = PDF, bytes = 200 * 1024 } = {}) {
  const file = new File(['%PDF-1.7'], name, { type })
  Object.defineProperty(file, 'size', { value: bytes })
  return file
}

// Records every write the form makes, so a test can assert nothing was saved.
function recordWrites() {
  const writes: { upload?: FormData; profile?: unknown; count: number } = { count: 0 }

  server.use(
    http.post(apiUrl('/api/profiles/uploads'), async ({ request }) => {
      writes.count += 1
      writes.upload = await request.formData()
      return HttpResponse.json({ key: UPLOAD_KEY, mimeType: PDF }, { status: 201 })
    }),
    http.post(apiUrl('/api/profiles'), async ({ request }) => {
      writes.count += 1
      writes.profile = await request.json()
      return HttpResponse.json({ ...TEST_PROFILE, ...(writes.profile as object) }, { status: 201 })
    }),
  )

  return writes
}

async function chooseLevel(user: ReturnType<typeof userEvent.setup>, name: string) {
  await user.click(screen.getByRole('combobox', { name: 'How experienced are you?' }))
  await user.click(await screen.findByRole('option', { name }))
}

async function fillRequiredAnswers(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText('What do you do?'), 'Product designer')
  await chooseLevel(user, 'Experienced')
}

async function openOnboarding() {
  signInAs({ profile: false })
  const router = renderRoute('/onboarding')
  await screen.findByRole('heading', { name: 'Set up your profile' })
  return router
}

describe('Onboarding (integration)', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('sends a signed-in user without a profile from Home to onboarding', async () => {
    signInAs({ profile: false })

    const router = renderRoute('/home')

    expect(await screen.findByRole('heading', { name: 'Set up your profile' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/onboarding')
  })

  it('sends a user who has a profile home', async () => {
    signInAs()

    const router = renderRoute('/onboarding')

    expect(await screen.findByText('Ada Obi')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/home')
  })

  it('sends a signed-out visitor to sign-in', async () => {
    const router = renderRoute('/onboarding')

    expect(await screen.findByRole('button', { name: 'Sign in' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/sign-in')
  })

  it('shows every question in the profile fields on one screen', async () => {
    await openOnboarding()

    expect(screen.getByLabelText('What do you do?')).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'How experienced are you?' })).toBeInTheDocument()
    expect(screen.getByLabelText('What do you want help with?')).toBeInTheDocument()
    expect(screen.getByLabelText('A file for context')).toBeInTheDocument()
  })

  it('flags every missing required answer and saves nothing', async () => {
    const writes = recordWrites()
    await openOnboarding()

    await userEvent.click(screen.getByRole('button', { name: 'Save and continue' }))

    expect(await screen.findByText('Answer this question')).toBeInTheDocument()
    expect(screen.getByText('Choose an option')).toBeInTheDocument()
    expect(writes.count).toBe(0)
  })

  it.each([
    ['a file that is not a PDF or image', contextFile({ name: 'notes.txt', type: 'text/plain' }), 'Use a PDF, PNG or JPG'],
    ['a file over 5 MB', contextFile({ bytes: 5 * MB + 1 }), 'That file is over 5 MB'],
  ])('rejects %s and saves nothing', async (_, file, message) => {
    const writes = recordWrites()
    const user = userEvent.setup({ applyAccept: false })
    await openOnboarding()

    await fillRequiredAnswers(user)
    await user.upload(screen.getByLabelText('A file for context'), file)
    await user.click(screen.getByRole('button', { name: 'Save and continue' }))

    expect(await screen.findByText(message)).toBeInTheDocument()
    expect(writes.count).toBe(0)
  })

  it('rejects an answer over its length limit', async () => {
    const writes = recordWrites()
    const user = userEvent.setup()
    await openOnboarding()

    await chooseLevel(user, 'Expert')
    await user.click(screen.getByLabelText('What do you do?'))
    await user.paste('x'.repeat(81))
    await user.click(screen.getByRole('button', { name: 'Save and continue' }))

    expect(await screen.findByText('Use 80 characters or fewer')).toBeInTheDocument()
    expect(writes.count).toBe(0)
  })

  it('saves the profile without the optional answers, uploading nothing', async () => {
    const writes = recordWrites()
    const user = userEvent.setup()
    await openOnboarding()

    await fillRequiredAnswers(user)
    await user.click(screen.getByRole('button', { name: 'Save and continue' }))

    expect(await screen.findByRole('heading', { name: "You're in, Ada." })).toBeInTheDocument()
    expect(writes.upload).toBeUndefined()
    expect(writes.profile).toEqual({ answers: { role: 'Product designer', 'experience-level': 'experienced' } })
  })

  it('uploads the file, creates the profile, welcomes the user and goes home on its own', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const writes = recordWrites()
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    const router = await openOnboarding()

    await fillRequiredAnswers(user)
    await user.type(screen.getByLabelText('What do you want help with?'), '  Plan my week.  ')
    await user.upload(screen.getByLabelText('A file for context'), contextFile())
    await user.click(screen.getByRole('button', { name: 'Save and continue' }))

    expect(await screen.findByRole('heading', { name: "You're in, Ada." })).toBeInTheDocument()
    expect(writes.upload?.get('purpose')).toBe('profile-file')
    expect(writes.upload?.has('file')).toBe(true)

    expect(writes.profile).toEqual({
      answers: {
        role: 'Product designer',
        'experience-level': 'experienced',
        goals: 'Plan my week.',
        'reference-file': { key: UPLOAD_KEY, mimeType: PDF },
      },
    })

    expect(router.state.location.pathname).toBe('/onboarding')

    // The profile now exists, so Home's gate lets the user in.
    signInAs()
    await act(() => vi.advanceTimersByTimeAsync(2500))

    expect(await screen.findByText('Ada Obi')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/home')
  })

  it.each([
    [413, 'That file is over 5 MB'],
    [400, 'Use a PDF, PNG or JPG'],
  ])('shows an upload rejected with %i on the file field', async (status, message) => {
    server.use(
      http.post(apiUrl('/api/profiles/uploads'), () => HttpResponse.json({ message: 'Rejected', statusCode: status }, { status })),
    )

    const user = userEvent.setup()
    await openOnboarding()

    await fillRequiredAnswers(user)
    await user.upload(screen.getByLabelText('A file for context'), contextFile())
    await user.click(screen.getByRole('button', { name: 'Save and continue' }))

    expect(await screen.findByText(message)).toBeInTheDocument()
  })

  it.each([
    ['the upload', '/api/profiles/uploads', 'We could not upload your file. Try again.'],
    ['saving the profile', '/api/profiles', 'We could not save your profile. Try again.'],
  ])('keeps the answers on screen when %s fails', async (_, path, message) => {
    recordWrites()
    server.use(http.post(apiUrl(path), () => HttpResponse.json({ message: 'Boom', statusCode: 500 }, { status: 500 })))
    const user = userEvent.setup()
    const router = await openOnboarding()

    await fillRequiredAnswers(user)
    await user.upload(screen.getByLabelText('A file for context'), contextFile())
    await user.click(screen.getByRole('button', { name: 'Save and continue' }))

    expect(await screen.findByText(message)).toBeInTheDocument()
    expect(screen.getByLabelText('What do you do?')).toHaveValue('Product designer')
    expect(screen.getByText('brief.pdf')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/onboarding')
  })

  it('goes home when the profile was already created, for example in another tab', async () => {
    recordWrites()

    server.use(
      http.post(apiUrl('/api/profiles'), () => {
        signInAs()
        return HttpResponse.json({ message: 'Profile already exists', statusCode: 409 }, { status: 409 })
      }),
    )

    const user = userEvent.setup()
    const router = await openOnboarding()

    await fillRequiredAnswers(user)
    await user.click(screen.getByRole('button', { name: 'Save and continue' }))

    expect(await screen.findByText('Ada Obi')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/home')
  })
})
