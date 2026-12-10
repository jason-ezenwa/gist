import { APP_CONFIG, SESSION_LIMITS, type CreateSessionRequest, type MonthlySessionLimitError } from '@agent-app/contracts'
import { useId, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { ApiError } from '@/lib/api/api-fetch'
import { sessionPath } from '@/lib/auth/auth.constants'
import { useCreateSession } from '../hooks/use-sessions'
import { formatResetDate } from '../session-format'
import { FORM_ERRORS } from '../sessions.constants'
import type { SessionPageState } from '../chat/chat.types'

function requestFor(value: string): CreateSessionRequest | string {
  const trimmed = value.trim()
  if (!trimmed) return FORM_ERRORS.empty
  if (trimmed.length > SESSION_LIMITS.turnMessageMaxLength) return FORM_ERRORS.tooLong
  return { message: trimmed }
}

function SubmitError({ error }: { error: unknown }) {
  if (error instanceof ApiError && error.code === 'monthly-session-limit') {
    const body: Partial<Record<keyof MonthlySessionLimitError, unknown>> = error.body ?? {}
    const limit = typeof body.limit === 'number' ? body.limit : SESSION_LIMITS.sessionsPerMonth
    const resetsAt = typeof body.resetsAt === 'string' ? body.resetsAt : null

    return (
      <p role="alert" className="text-small text-destructive-ink">
        You've used all {limit} sessions this month.
        {resetsAt ? ` More on ${formatResetDate(resetsAt)}.` : null}
      </p>
    )
  }

  return (
    <p role="alert" className="text-small text-destructive-ink">
      {FORM_ERRORS.failed}
    </p>
  )
}

// Starts a session from its first message, and opens it to answer that message.
export function NewSessionForm({ usageLabel }: { usageLabel?: string }) {
  const navigate = useNavigate()
  const createSession = useCreateSession()

  const [value, setValue] = useState('')
  const [invalid, setInvalid] = useState<string | null>(null)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const request = requestFor(value)

    if (typeof request === 'string') {
      setInvalid(request)
      return
    }

    setInvalid(null)
    createSession.mutate(request, { onSuccess: ({ id }) => navigate(sessionPath(id), { state: { startTurn: true } satisfies SessionPageState }) })
  }

  const errorId = useId()

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4 md:gap-5">
      <h2 className="text-title">New session</h2>
      <Textarea
        aria-label="Message"
        placeholder={`What can ${APP_CONFIG.agent.name} help with?`}
        rows={5}
        className="max-h-96 min-h-32"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        aria-invalid={invalid ? true : undefined}
        aria-describedby={invalid ? errorId : undefined}
      />
      {invalid ? (
        <p id={errorId} role="alert" className="text-small text-destructive-ink">
          {invalid}
        </p>
      ) : null}
      {createSession.isError ? <SubmitError error={createSession.error} /> : null}
      <div className="flex items-center justify-between gap-3">
        {usageLabel ? <span className="text-label text-muted-foreground">{usageLabel}</span> : <span />}
        <Button type="submit" variant="primary" size="lg" loading={createSession.isPending}>
          Start
        </Button>
      </div>
    </form>
  )
}
