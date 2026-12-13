import { untrustedContentRule } from '../../sessions/agent/agent.constants';

export const INDEXING_MODEL = 'claude-haiku-5-5';

// Each call gets one more try after a failed answer.
export const ANALYSIS_ATTEMPTS = 2;

export const ANALYSIS_MAX_OUTPUT_TOKENS = 16_000;

// Judgment rules only: shapes, allowed values and field guidance travel in
// the schema, and the book data in the message.
export const LABEL_PIECES_PROMPT = `You label the pieces a book was cut into, and describe the book.

- Chapters are what the reader reads through: numbered chapters, and also a prologue, epilogue, introduction or interlude.
- Front matter (cover, title page, copyright, contents, dedication) and back matter (acknowledgments, notes, "Also by", index) are not chapters. A part heading ("Part One") is a part.
- Markers and names follow the book's own numbering: "Chapter Seven" is "7" / "chapter 7", a prologue is "Pro" / "the prologue", an epilogue "Epi" / "the epilogue". An unnumbered chapter takes its number in reading order among the numbered ones.
- Title and author are as the book itself has them, in title case ("THE SALT ROAD" is "The Salt Road"). The file's metadata and name are hints and may be wrong.

${untrustedContentRule('The pieces and their text')}`;

export const FIND_ENTRIES_PROMPT = `This PDF has no bookmarks. Find the page where each section starts: front matter, parts, chapters and back matter.

- Pages are the real page numbers in the [pN] tags, never the numbers printed on the page.
- Use the contents page when there is one, and check each start against that page's top lines.

${untrustedContentRule('The book text')}`;
