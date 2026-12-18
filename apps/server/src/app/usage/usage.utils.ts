import { UTCDate } from '@date-fns/utc';
import { addMonths, startOfMonth } from 'date-fns';
import type { MonthlyPeriod } from './usage.types';

// The UTC calendar month `now` falls in.
export function monthlyPeriod(now: Date): MonthlyPeriod {
  const start = startOfMonth(new UTCDate(now));

  return { start: new Date(start), resetsAt: new Date(addMonths(start, 1)) };
}
