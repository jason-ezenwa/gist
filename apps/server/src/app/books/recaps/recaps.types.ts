import type { RecapOutput, RecapStyle } from '@gist/contracts';
import type { Recap } from './recap.schema';

export type RecapInput = {
  chapterText: string;
  castSoFar: string[];
  recapStyle: RecapStyle;
};

export type RecapUsage = { inputTokens: number; outputTokens: number };

export type WrittenRecap =
  | { ok: true; recap: RecapOutput; attempt: number; usage: RecapUsage }
  | { ok: false; attempt: number; usage: RecapUsage };

// What a recap's logs carry.
export type RecapLogContext = {
  userId: string;
  bookId: string;
  chapterId: string;
};

export type ReadyRecap = RecapOutput & Pick<Recap, 'position'>;
