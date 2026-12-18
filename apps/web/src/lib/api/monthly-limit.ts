import { UTCDate } from '@date-fns/utc'
import { format } from 'date-fns'
import { ApiError } from './api-fetch'

// "December 1". Monthly caps reset on the UTC calendar month, so the date is read in UTC.
export function formatResetDate(iso: string): string {
  return format(new UTCDate(iso), 'MMMM d')
}

// A monthly cap's 429 (`code`), read loosely: `limit` falls back to the shared constant,
// and `resetsOn` is " More on December 1." or empty. Null for any other error.
export function monthlyLimitOf(
  error: unknown,
  code: string,
  fallbackLimit: number,
): { limit: number; resetsOn: string } | null {
  if (!(error instanceof ApiError) || error.code !== code) return null

  const { limit, resetsAt } = error.body ?? {}

  return {
    limit: typeof limit === 'number' ? limit : fallbackLimit,
    resetsOn: typeof resetsAt === 'string' ? ` More on ${formatResetDate(resetsAt)}.` : '',
  }
}
