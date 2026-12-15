import { z } from "zod";
import { GENRE_VALUES } from "./profile.js";
import type { ChapterRecapSummary } from "./recaps.js";

// A draft waits for "Add to my shelf"; only on-shelf books are listed.
export const BOOK_STATUSES = ["draft", "on-shelf"] as const;
export type BookStatus = (typeof BOOK_STATUSES)[number];

export const BOOK_KINDS = ["fiction", "nonfiction"] as const;
export type BookKind = (typeof BOOK_KINDS)[number];

export const BOOK_FORMATS = ["epub", "pdf"] as const;
export type BookFormat = (typeof BOOK_FORMATS)[number];

export const PIECE_LABELS = [
  "chapter",
  "part",
  "front-matter",
  "back-matter",
] as const;

export type PieceLabel = (typeof PIECE_LABELS)[number];

export const BOOK_ERROR_CODES = [
  // The file is the problem: no text, no pieces or no chapters.
  "book-unreadable",
  // Our side failed: the AI or storage, after its retry.
  "book-processing-failed",
  "already-on-shelf",
] as const;

export type BookErrorCode = (typeof BOOK_ERROR_CODES)[number];

export const CHAPTER_MARKER_MAX_LENGTH = 4;
export const CHAPTER_NAME_MAX_LENGTH = 40;

// One piece the code cut from the book, as the labelling call sees it.
export const pieceForAnalysisSchema = z.object({
  index: z.number().int().nonnegative(),
  heading: z.string(),
  part: z.string().optional(),
  wordCount: z.number().int(),
  opening: z.string(),
  hint: z.string().optional(),
});

export type PieceForAnalysis = z.infer<typeof pieceForAnalysisSchema>;

export const labelPiecesInputSchema = z.object({
  fileTitle: z.string().optional(),
  fileAuthor: z.string().optional(),
  fileName: z.string(),
  pieces: z.array(pieceForAnalysisSchema),
});

export type LabelPiecesInput = z.infer<typeof labelPiecesInputSchema>;

export const chapterPieceSchema = z.object({
  index: z.number().int().nonnegative(),
  label: z.literal("chapter"),
  marker: z
    .string()
    .min(1)
    .max(CHAPTER_MARKER_MAX_LENGTH)
    .describe(
      'Text inside the chapter circle, e.g. "7", "Pro", "Epi". Numbered chapters use digits, so "II" is "2"',
    ),
  name: z
    .string()
    .min(1)
    .max(CHAPTER_NAME_MAX_LENGTH)
    .describe(
      'The chapter as said in a sentence, lower case, e.g. "chapter 7", "the prologue"',
    ),
});

export const otherPieceSchema = z.object({
  index: z.number().int().nonnegative(),
  label: z.enum(["part", "front-matter", "back-matter"]),
});

export const bookAnalysisSchema = z.object({
  title: z.string().min(1).describe("The book's title as printed"),
  author: z.string().min(1).describe("The author's name as printed"),
  kind: z.enum(BOOK_KINDS),
  genres: z.array(z.enum(GENRE_VALUES)).min(1),
  mood: z
    .string()
    .min(1)
    .max(80)
    .describe('A few words on the book\'s tone, e.g. "wry, slow-burning"'),
  pieces: z
    .array(
      z.discriminatedUnion("label", [chapterPieceSchema, otherPieceSchema]),
    )
    .describe("Every piece sent, by its index"),
});

export type BookAnalysis = z.infer<typeof bookAnalysisSchema>;

// Where each chapter starts in a PDF without bookmarks, by real page number.
export const bookEntriesSchema = z.object({
  entries: z
    .array(
      z.object({
        heading: z
          .string()
          .min(1)
          .describe(
            'The heading exactly as printed on that page, such as "II" or "Chapter Two"',
          ),
        page: z.number().int().positive(),
      }),
    )
    .min(1),
});

export type BookEntries = z.infer<typeof bookEntriesSchema>;

// "Add to my shelf". Only this state change, so it can't become a general edit.
export const addToShelfSchema = z.strictObject({
  status: z.literal("on-shelf"),
});

export type AddToShelfRequest = z.infer<typeof addToShelfSchema>;

export type ChapterLabel = { marker: string; name: string };

export type BookPreview = {
  id: string;
  title: string;
  author: string;
  chapterCount: number;
  // A signed URL, or null when the app draws the generated cover.
  coverUrl: string | null;
  // In reading order, for the chapter run.
  chapters: ChapterLabel[];
};

export type AddBookResponse =
  | { result: "draft"; book: BookPreview }
  | { result: "already-on-shelf"; bookId: string };

export type ShelfBook = {
  id: string;
  title: string;
  author: string;
  coverUrl: string | null;
  chapterCount: number;
  finishedCount: number;
  nextChapter: ChapterLabel | null;
};

export type BookChapter = {
  id: string;
  position: number;
  marker: string;
  name: string;
  heading: string;
  part: string | null;
  finishedAt: string | null;
  // Set once the chapter is finished.
  recap: ChapterRecapSummary | null;
};

export type BookDetail = ShelfBook & { chapters: BookChapter[] };
