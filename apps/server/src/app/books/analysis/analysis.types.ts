export type AnalysisResult<T> =
  | { ok: true; value: T }
  // `no-chapters`: a valid answer that found no chapters, so the book is the problem.
  | { ok: false; reason: 'failed' | 'no-chapters' };

export type AnalysisStep = 'label-pieces' | 'find-entries';

export type AnalysisCheck = 'ok' | 'invalid' | 'no-chapters';
