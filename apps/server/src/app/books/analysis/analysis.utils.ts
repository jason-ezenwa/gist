import type { BookAnalysis, BookEntries } from '@gist/contracts';
import type { AnalysisCheck } from './analysis.types';

// Every index sent appears exactly once, and at least one is a chapter.
export function checkAnalysis(
  analysis: BookAnalysis,
  pieceCount: number,
): AnalysisCheck {
  const indexes = analysis.pieces.map((piece) => piece.index);

  const complete =
    indexes.length === pieceCount &&
    new Set(indexes).size === pieceCount &&
    indexes.every((index) => index < pieceCount);

  if (!complete) return 'invalid';

  return analysis.pieces.some((piece) => piece.label === 'chapter')
    ? 'ok'
    : 'no-chapters';
}

// Real pages, within the book and in order. Two entries may share a page:
// cutPdf splits it where the next heading appears.
export function checkEntries(
  entries: BookEntries['entries'],
  numPages: number,
): boolean {
  return (
    entries.length > 0 &&
    entries.every(
      (entry, i) =>
        entry.page >= 1 &&
        entry.page <= numPages &&
        (i === 0 || entry.page >= entries[i - 1].page),
    )
  );
}
