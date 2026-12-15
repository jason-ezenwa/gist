import type { RecapOutput } from '@gist/contracts';
import { describe, expect, it } from 'vitest';
import { castSoFar, parseWrittenRecap, previewMessages } from './recaps.utils';

const text = (from: string, line = 'hello') =>
  ({ kind: 'text', from, text: line }) as const;

const recap = (overrides: Partial<RecapOutput> = {}): RecapOutput => ({
  cast: ['Margaret', 'Celia', 'The Dowager'],
  messages: [
    text('Margaret', 'it was ONE dance'),
    text('Celia', 'with the wrong brother. in front of everyone.'),
    text('The Dowager', 'I have never been so delighted'),
    { kind: 'deleted', from: 'Margaret', count: 2 },
    text('Margaret', 'grandmother did you PLAN this'),
    { kind: 'left', from: 'The Dowager' },
  ],
  preview: [1, 2],
  ...overrides,
});

describe('parseWrittenRecap', () => {
  it('accepts a recap whose speakers are all in the cast and whose preview is text', () => {
    expect(parseWrittenRecap(recap())).toEqual(recap());
  });

  it('refuses a message from someone outside the cast', () => {
    const messages = [
      ...recap().messages,
      { kind: 'left', from: 'Lord Ashby' } as const,
    ];

    expect(parseWrittenRecap(recap({ messages }))).toBeNull();
  });

  it('refuses a preview that points at an action', () => {
    expect(parseWrittenRecap(recap({ preview: [1, 3] }))).toBeNull();
  });

  it('refuses a preview that points past the last message', () => {
    expect(parseWrittenRecap(recap({ preview: [1, 6] }))).toBeNull();
  });

  it('refuses a cast that names someone twice', () => {
    expect(
      parseWrittenRecap(
        recap({ cast: ['Margaret', 'Celia', 'The Dowager', 'Celia'] }),
      ),
    ).toBeNull();
  });

  it('refuses a preview that repeats a line', () => {
    expect(parseWrittenRecap(recap({ preview: [1, 1] }))).toBeNull();
  });

  it.each([
    ['fewer than 6 messages', { messages: recap().messages.slice(0, 5) }],
    [
      'more than 20 messages',
      { messages: Array.from({ length: 21 }, () => text('Celia')) },
    ],
    ['one preview line', { preview: [0] }],
    ['four preview lines', { preview: [0, 1, 2, 4] }],
    ['no cast', { cast: [] }],
  ])('refuses %s', (_, overrides) => {
    expect(parseWrittenRecap(recap(overrides))).toBeNull();
  });
});

describe('castSoFar', () => {
  it('keeps every name once, in reading order of first appearance', () => {
    expect(
      castSoFar([
        { position: 3, cast: ['Celia', 'Lord Ashby'] },
        { position: 1, cast: ['Margaret', 'Celia'] },
        { position: 2, cast: ['The Dowager', 'Margaret'] },
      ]),
    ).toEqual(['Margaret', 'Celia', 'The Dowager', 'Lord Ashby']);
  });

  it('is empty before any recap is ready', () => {
    expect(castSoFar([])).toEqual([]);
  });
});

describe('previewMessages', () => {
  it('returns the preview text messages in the order given', () => {
    expect(previewMessages(recap({ preview: [4, 0] }))).toEqual([
      text('Margaret', 'grandmother did you PLAN this'),
      text('Margaret', 'it was ONE dance'),
    ]);
  });
});
