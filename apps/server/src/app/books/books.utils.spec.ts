import type { BookAnalysis } from '@gist/contracts';
import { describe, expect, it } from 'vitest';
import type { BookPiece, PdfPageText } from './books.types';
import {
  cutHtml,
  cutPdf,
  entriesPromptText,
  resolveEpubHref,
  entriesFromOutline,
  isNextToFinish,
  selectChapters,
  summariseProgress,
} from './books.utils';

// A page whose lines are drawn top to bottom, 20 points apart.
const page = (...lines: string[]): PdfPageText => ({
  items: lines.map((text, index) => ({
    text,
    y: 740 - index * 20,
    endOfLine: true,
  })),
});

describe('cutPdf', () => {
  const pages = [
    page('Contents', 'Chapter One ... 2'),
    page('CHAPTER ONE', 'It was a cold morning.'),
    page('The harbour was empty.'),
    page('CHAPTER TWO', 'She came back.'),
    page('The end of it all.'),
  ];

  it('runs each piece from its page to the page before the next entry', () => {
    const pieces = cutPdf(pages, [
      { heading: 'Chapter One', page: 2 },
      { heading: 'Chapter Two', page: 4 },
    ]);

    expect(pieces.map((piece) => piece.text)).toEqual([
      'CHAPTER ONE\nIt was a cold morning.\n\nThe harbour was empty.',
      'CHAPTER TWO\nShe came back.\n\nThe end of it all.',
    ]);
  });

  it('runs the last piece to the last page', () => {
    const [last] = cutPdf(pages, [{ heading: 'Chapter Two', page: 4 }]);

    expect(last.text).toContain('The end of it all.');
  });

  it('keeps the entry heading and part', () => {
    const [piece] = cutPdf(pages, [
      { heading: 'Chapter One', page: 2, part: 'Part One' },
    ]);

    expect(piece).toMatchObject({ heading: 'Chapter One', part: 'Part One' });
  });

  const shared = [
    page('Chapter One', 'Short first chapter.', 'Chapter Two', 'Second starts.'),
    page('Second goes on.'),
  ];

  it('splits a shared page at the next entry position', () => {
    const pieces = cutPdf(shared, [
      { heading: 'Chapter One', page: 1, y: 750 },
      { heading: 'Chapter Two', page: 1, y: 700 },
    ]);

    expect(pieces.map((piece) => piece.text)).toEqual([
      'Chapter One\nShort first chapter.',
      'Chapter Two\nSecond starts.\n\nSecond goes on.',
    ]);
  });

  it('splits a shared page where the next heading appears when there is no position', () => {
    const pieces = cutPdf(shared, [
      { heading: 'Chapter One', page: 1 },
      { heading: 'chapter  two', page: 1 },
    ]);

    expect(pieces.map((piece) => piece.text)).toEqual([
      'Chapter One\nShort first chapter.',
      'Chapter Two\nSecond starts.\n\nSecond goes on.',
    ]);
  });

  it('gives the whole page to the first entry on it when its heading is not found', () => {
    const pieces = cutPdf([page('Words.'), page('Untitled start.')], [
      { heading: 'One', page: 1 },
      { heading: 'The Storm', page: 2 },
    ]);

    expect(pieces.map((piece) => piece.text)).toEqual(['Words.', 'Untitled start.']);
  });

  it('starts a later entry nowhere when its heading is not on the shared page', () => {
    const pieces = cutPdf(
      [page('Chapter 3', 'Third.', 'Chapter 4', 'Fourth.')],
      [
        { heading: 'Chapter 3', page: 1 },
        { heading: 'Part Two', page: 1 },
        { heading: 'Chapter 4', page: 1, y: 705 },
      ],
    );

    expect(pieces.map((piece) => [piece.heading, piece.text])).toEqual([
      ['Chapter 3', 'Chapter 3\nThird.'],
      ['Chapter 4', 'Chapter 4\nFourth.'],
    ]);
  });

  it('gives text above the next entry on its first page to the piece before', () => {
    const pieces = cutPdf(
      [page('Chapter One', 'Start.'), page('End of one.', 'Chapter Two', 'Start two.')],
      [
        { heading: 'Chapter One', page: 1 },
        { heading: 'Chapter Two', page: 2, y: 725 },
      ],
    );

    expect(pieces.map((piece) => piece.text)).toEqual([
      'Chapter One\nStart.\n\nEnd of one.',
      'Chapter Two\nStart two.',
    ]);
  });

  it('splits at the position even when a footer comes first in the page content', () => {
    const pieces = cutPdf(
      [
        {
          items: [
            { text: '12', y: 20, endOfLine: true },
            { text: 'End of one.', y: 700, endOfLine: true },
            { text: 'Chapter Two', y: 400, endOfLine: true },
            { text: 'Start two.', y: 380, endOfLine: true },
          ],
        },
      ],
      [
        { heading: 'Chapter One', page: 1, y: 800 },
        { heading: 'Chapter Two', page: 1, y: 410 },
      ],
    );

    expect(pieces.map((piece) => piece.text)).toEqual([
      'End of one.',
      'Chapter Two\nStart two.\n12',
    ]);
  });

  it('drops pieces with no text', () => {
    const pieces = cutPdf([page(), page('Words here.')], [
      { heading: 'Blank', page: 1 },
      { heading: 'Chapter', page: 2 },
    ]);

    expect(pieces.map((piece) => piece.heading)).toEqual(['Chapter']);
  });
});

describe('entriesFromOutline', () => {
  it('flattens nested bookmarks, children keeping the parent heading as part', () => {
    const entries = entriesFromOutline([
      { heading: 'Contents', page: 1, children: [] },
      {
        heading: 'Part One',
        page: 2,
        children: [
          { heading: 'Chapter 1', page: 2, y: 600, children: [] },
          { heading: 'Chapter 2', page: 5, children: [] },
        ],
      },
    ]);

    expect(entries).toEqual([
      { heading: 'Contents', page: 1 },
      { heading: 'Part One', page: 2 },
      { heading: 'Chapter 1', page: 2, y: 600, part: 'Part One' },
      { heading: 'Chapter 2', page: 5, part: 'Part One' },
    ]);
  });

  it('sorts by page and drops bookmarks without a page', () => {
    const entries = entriesFromOutline([
      { heading: 'Later', page: 9, children: [] },
      { heading: 'Broken', page: null, children: [] },
      { heading: 'Earlier', page: 3, children: [] },
    ]);

    expect(entries.map((entry) => entry.heading)).toEqual(['Earlier', 'Later']);
  });

  it('orders bookmarks on the same page top to bottom', () => {
    const entries = entriesFromOutline([
      { heading: 'Lower', page: 4, y: 300, children: [] },
      { heading: 'Upper', page: 4, y: 700, children: [] },
    ]);

    expect(entries.map((entry) => entry.heading)).toEqual(['Upper', 'Lower']);
  });
});

describe('cutHtml', () => {
  const html = `<html><head><title>t</title><style>p{}</style><script>bad()</script></head>
    <body><section epub:type="bodymatter chapter" id="c1"><h1>One</h1><p>First   para.</p><p>Second <em>para</em>.</p></section>
    <section id="c2" epub:type="chapter"><h1>Two</h1><p>Third.</p></section></body></html>`;

  it('reads the whole file as paragraphs when no anchor is given', () => {
    const [section] = cutHtml(html, [null]);

    expect(section.text).toBe('One\n\nFirst para.\n\nSecond para.\n\nTwo\n\nThird.');
  });

  it('cuts a file from one anchor to the next', () => {
    const sections = cutHtml(html, ['c1', 'c2']);

    expect(sections.map((section) => section.text)).toEqual([
      'One\n\nFirst para.\n\nSecond para.',
      'Two\n\nThird.',
    ]);
  });

  it('takes the epub:type of each section as its hint', () => {
    const sections = cutHtml(html, ['c1', 'c2']);

    expect(sections.map((section) => section.hint)).toEqual([
      'bodymatter chapter',
      'chapter',
    ]);
  });

  it('reads XHTML with self-closed head elements', () => {
    const [section] = cutHtml(
      '<html><head><title/><script src="x.js"/><link rel="stylesheet" href="s.css"/></head><body><p>Hello chapter.</p></body></html>',
      [null],
    );

    expect(section.text).toBe('Hello chapter.');
  });

  it('ends a section at the nearest anchor after it, whatever the contents order', () => {
    const sections = cutHtml(html, ['c2', 'c1']);

    expect(sections.map((section) => section.text)).toEqual([
      'Two\n\nThird.',
      'One\n\nFirst para.\n\nSecond para.',
    ]);
  });

  it('gives a start shared by a part and its first chapter to the chapter', () => {
    const sections = cutHtml(html, ['c1', 'c1']);

    expect(sections.map((section) => section.text)).toEqual([
      '',
      'One\n\nFirst para.\n\nSecond para.\n\nTwo\n\nThird.',
    ]);
  });

  it('never includes script or style text', () => {
    const [section] = cutHtml(html, [null]);

    expect(section.text).not.toContain('bad()');
    expect(section.text).not.toContain('p{}');
  });
});

describe('selectChapters', () => {
  const pieces: BookPiece[] = [
    { heading: 'Copyright', text: 'All rights reserved.' },
    { heading: 'Prologue', text: 'Before it all began.' },
    { heading: 'Part One', text: 'PART ONE' },
    { heading: 'One', part: 'Part One', text: 'The first chapter text here.' },
    { heading: 'Acknowledgments', text: 'Thanks.' },
  ];

  const analysis: BookAnalysis = {
    title: 'Book',
    author: 'Author',
    kind: 'fiction',
    genres: ['literary'],
    mood: 'calm',
    pieces: [
      { index: 4, label: 'back-matter' },
      { index: 3, label: 'chapter', marker: '1', name: 'chapter 1' },
      { index: 0, label: 'front-matter' },
      { index: 2, label: 'part' },
      { index: 1, label: 'chapter', marker: 'Pro', name: 'the prologue' },
    ],
  };

  it('keeps chapters only, numbered 1, 2, 3… in reading order', () => {
    expect(selectChapters(pieces, analysis)).toEqual([
      {
        position: 1,
        marker: 'Pro',
        name: 'the prologue',
        heading: 'Prologue',
        text: 'Before it all began.',
        wordCount: 4,
      },
      {
        position: 2,
        marker: '1',
        name: 'chapter 1',
        heading: 'One',
        part: 'Part One',
        text: 'The first chapter text here.',
        wordCount: 5,
      },
    ]);
  });
});

describe('selectChapters with a flat contents list', () => {
  it('gives each chapter the part piece before it', () => {
    const flat: BookPiece[] = [
      { heading: 'Part One', text: 'Part One' },
      { heading: 'Chapter 1', text: 'One.' },
      { heading: 'Part Two', text: 'Part Two' },
      { heading: 'Chapter 2', text: 'Two.' },
    ];

    const chapters = selectChapters(flat, {
      title: 'Book',
      author: 'Author',
      kind: 'fiction',
      genres: ['literary'],
      mood: 'calm',
      pieces: [
        { index: 0, label: 'part' },
        { index: 1, label: 'chapter', marker: '1', name: 'chapter 1' },
        { index: 2, label: 'part' },
        { index: 3, label: 'chapter', marker: '2', name: 'chapter 2' },
      ],
    });

    expect(chapters.map((chapter) => chapter.part)).toEqual(['Part One', 'Part Two']);
  });
});

describe('summariseProgress', () => {
  it('counts finished chapters and names the first unfinished one', () => {
    expect(
      summariseProgress([
        { marker: 'Pro', name: 'the prologue', finishedAt: new Date() },
        { marker: '1', name: 'chapter 1' },
        { marker: '2', name: 'chapter 2' },
      ]),
    ).toEqual({
      finishedCount: 1,
      nextChapter: { marker: '1', name: 'chapter 1' },
    });
  });

  it('has no next chapter once every chapter is finished', () => {
    expect(
      summariseProgress([{ marker: '1', name: 'chapter 1', finishedAt: new Date() }]),
    ).toEqual({ finishedCount: 1, nextChapter: null });
  });
});

describe('isNextToFinish', () => {
  const chapters = [
    { id: 'pro', finishedAt: new Date() },
    { id: 'one' },
    { id: 'two' },
  ];

  it('allows the first unfinished chapter', () => {
    expect(isNextToFinish(chapters, 'one')).toBe(true);
  });

  it.each([
    ['a later chapter', 'two'],
    ['a finished chapter', 'pro'],
    ['a chapter not in the book', 'other'],
  ])('refuses %s', (_, chapterId) => {
    expect(isNextToFinish(chapters, chapterId)).toBe(false);
  });

  it('refuses every chapter once the book is finished', () => {
    expect(isNextToFinish([{ id: 'one', finishedAt: new Date() }], 'one')).toBe(false);
  });
});

describe('entriesPromptText', () => {
  it('tags the first pages in full and the top lines of every page with real page numbers', () => {
    const text = entriesPromptText(
      [page('Contents', 'One ... 1'), page('CHAPTER ONE', 'The Ball', 'It began.')],
      1,
      2,
    );

    expect(text).toBe(
      'First pages in full:\n[p1] Contents\n[p1] One ... 1\n\nTop lines of every page:\n[p1] Contents  One ... 1\n[p2] CHAPTER ONE  The Ball',
    );
  });
});

describe('resolveEpubHref', () => {
  it.each([
    ['OEBPS/nav.xhtml', 'text/ch1.xhtml#start', 'OEBPS/text/ch1.xhtml', 'start'],
    ['OEBPS/text/nav.xhtml', '../ch%201.xhtml', 'OEBPS/ch 1.xhtml', null],
    ['OEBPS/ch1.xhtml', '#note', 'OEBPS/ch1.xhtml', 'note'],
  ])('resolves %s + %s', (from, href, path, anchor) => {
    expect(resolveEpubHref(from, href)).toEqual({ path, anchor });
  });
});
