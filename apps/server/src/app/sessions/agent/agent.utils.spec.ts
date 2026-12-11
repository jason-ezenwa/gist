import { describe, expect, it } from 'vitest';
import { profileSystemMessage } from './agent.utils';

describe('profileSystemMessage', () => {
  it('names the genres and recap style by their labels', () => {
    expect(
      profileSystemMessage({
        genres: ['big-ideas', 'mysteries'],
        recapStyle: 'thoughtful',
      }),
    ).toBe(
      [
        '<reading-preferences>',
        JSON.stringify({
          'Genres they have been reading': ['Big ideas', 'Mysteries'],
          'Recap style': 'Thoughtful',
        }),
        '</reading-preferences>',
      ].join('\n'),
    );
  });
});
