import type { BookAnalysis } from '@gist/contracts';
import { describe, expect, it } from 'vitest';
import { checkAnalysis, checkEntries } from './analysis.utils';

const base: Omit<BookAnalysis, 'pieces'> = {
  title: 'Book',
  author: 'Author',
  kind: 'fiction',
  genres: ['fantasy'],
  mood: 'bright',
};

const chapter = (index: number) =>
  ({ index, label: 'chapter', marker: String(index), name: `chapter ${index}` }) as const;

describe('checkAnalysis', () => {
  it('passes when every index sent appears once and one is a chapter', () => {
    expect(
      checkAnalysis({ ...base, pieces: [{ index: 0, label: 'front-matter' }, chapter(1)] }, 2),
    ).toBe('ok');
  });

  it.each([
    ['an index missing', [chapter(0)]],
    ['an index twice', [chapter(0), chapter(0), chapter(1)]],
    ['an index that was never sent', [chapter(0), chapter(1), chapter(2)]],
  ])('fails with %s', (_, pieces) => {
    expect(checkAnalysis({ ...base, pieces: [...pieces] }, 2)).toBe('invalid');
  });

  it('reports no chapters when every piece is something else', () => {
    expect(
      checkAnalysis(
        { ...base, pieces: [{ index: 0, label: 'front-matter' }, { index: 1, label: 'part' }] },
        2,
      ),
    ).toBe('no-chapters');
  });
});

describe('checkEntries', () => {
  it('passes pages in range and in order, two sharing a page', () => {
    expect(
      checkEntries(
        [{ heading: 'One', page: 3 }, { heading: 'Two', page: 9 }, { heading: 'Three', page: 9 }],
        10,
      ),
    ).toBe(true);
  });

  it.each([
    ['a page past the end', [{ heading: 'One', page: 11 }]],
    ['a page below 1', [{ heading: 'One', page: 0 }]],
    ['pages going down', [{ heading: 'One', page: 5 }, { heading: 'Two', page: 4 }]],
    ['no entries', []],
  ])('fails with %s', (_, entries) => {
    expect(checkEntries(entries, 10)).toBe(false);
  });
});
