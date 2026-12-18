import { describe, expect, it } from 'vitest';
import { lastMessageOf } from './sessions.utils';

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
