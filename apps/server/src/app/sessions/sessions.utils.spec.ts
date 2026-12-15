import { describe, expect, it } from 'vitest';
import { lastMessageOf, monthlyPeriod } from './sessions.utils';

describe('monthlyPeriod', () => {
  it('runs from the start of the UTC month to the start of the next', () => {
    expect(monthlyPeriod(new Date('2026-11-24T08:00:00Z'))).toEqual({
      start: new Date('2026-11-01T00:00:00Z'),
      resetsAt: new Date('2026-12-01T00:00:00Z'),
    });
  });

  it('rolls over the year in December', () => {
    expect(monthlyPeriod(new Date('2026-12-31T23:59:59Z'))).toEqual({
      start: new Date('2026-12-01T00:00:00Z'),
      resetsAt: new Date('2027-01-01T00:00:00Z'),
    });
  });

  it('starts a new month at midnight UTC, whatever the local time zone', () => {
    expect(monthlyPeriod(new Date('2026-12-01T00:00:00Z')).start).toEqual(
      new Date('2026-12-01T00:00:00Z'),
    );

    expect(monthlyPeriod(new Date('2026-11-30T23:59:59.999Z')).start).toEqual(
      new Date('2026-11-01T00:00:00Z'),
    );
  });
});

describe('lastMessageOf', () => {
  it("joins the message's text, leaving out tool steps", () => {
    expect(
      lastMessageOf({
        role: 'assistant',
        parts: [
          { type: 'step-start' },
          { type: 'text', text: 'Margaret was mortified.' },
          {
            type: 'tool-get_recap',
            toolCallId: 't1',
            state: 'output-available',
            input: {},
            output: {},
          },
          { type: 'text', text: ' And the Dowager?' },
        ],
      }),
    ).toEqual({
      role: 'assistant',
      text: 'Margaret was mortified. And the Dowager?',
    });
  });

  it('leaves out a compaction summary', () => {
    expect(
      lastMessageOf({
        role: 'assistant',
        parts: [
          {
            type: 'text',
            text: 'Earlier: the reader likes Celia.',
            providerMetadata: { anthropic: { type: 'compaction' } },
          },
          { type: 'text', text: 'Hello.' },
        ],
      }),
    ).toEqual({ role: 'assistant', text: 'Hello.' });
  });

  it('is null for a message with no text', () => {
    expect(
      lastMessageOf({ role: 'assistant', parts: [{ type: 'step-start' }] }),
    ).toBeNull();
  });
});
