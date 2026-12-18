import { CHAPTER_LIMITS, SESSION_LIMITS } from '@gist/contracts';
import type { MonthlyUsage } from './monthly-usage.schema';
import type { UsageKind } from './usage.types';

export const USAGE_CAPS = {
  chapters: {
    field: 'chaptersFinished',
    limit: CHAPTER_LIMITS.finishedPerMonth,
    code: 'monthly-chapter-limit',
    message: 'You have finished every chapter allowed this month',
  },
  sessions: {
    field: 'sessionsCreated',
    limit: SESSION_LIMITS.sessionsPerMonth,
    code: 'monthly-session-limit',
    message: 'You have used every session for this month',
  },
} as const satisfies Record<
  UsageKind,
  {
    field: keyof Pick<MonthlyUsage, 'chaptersFinished' | 'sessionsCreated'>;
    limit: number;
    code: string;
    message: string;
  }
>;
