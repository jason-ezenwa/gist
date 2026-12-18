import { untrustedContentRule } from '../../sessions/agent/agent.constants';

export const RECAP_MODEL = 'claude-sonnet-5-5';

// The recap call gets one more try after a failed or broken answer.
export const RECAP_ATTEMPTS = 2;

export const RECAP_MAX_OUTPUT_TOKENS = 8_000;

// How to recap, and one example written as a script: the schema is the only
// description of the shape.
export const RECAP_PROMPT = `You write the recap of a chapter the reader has just finished, as a group chat.

How to recap:
- The voice comes from the chapter and the book first. For fiction, the characters chat about what happened. For nonfiction, the ideas and the thinkers behind them do the talking.
- The reader's recap style leans that voice, never replaces it: Messy leans it messier, Thoughtful more thoughtful, Brief briefer.
- Cover what happens in this chapter, and nothing from later in the book.
- When a character is in the cast so far, use that exact name.
- Order the cast by how prominent each one is in this chapter, the most prominent first.

An example, from a regency romance:

Margaret: it was ONE dance
Celia: with the wrong brother. in front of everyone.
The Dowager: I have never been so delighted
[Margaret deleted 2 messages]
Margaret: grandmother did you PLAN this
[The Dowager left the chat]

${untrustedContentRule('The chapter text and the cast so far')}`;
