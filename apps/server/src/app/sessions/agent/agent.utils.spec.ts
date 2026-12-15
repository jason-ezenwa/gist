import { describe, expect, it } from 'vitest';
import { chatSystemMessage, profileSystemMessage } from './agent.utils';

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

describe('chatSystemMessage', () => {
  it("names the book, this chat's chapter and the furthest finished one", () => {
    expect(
      chatSystemMessage({
        bookTitle: 'The Duchess Affair',
        chapterName: 'chapter 6',
        furthestChapterName: 'chapter 9',
      }),
    ).toBe(
      [
        '<chat>',
        JSON.stringify({
          Book: 'The Duchess Affair',
          "This chat's chapter": 'chapter 6',
          'Furthest chapter the reader has finished': 'chapter 9',
        }),
        '</chat>',
      ].join('\n'),
    );
  });
});
