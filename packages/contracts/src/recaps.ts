import { z } from "zod";
import type { BookChapter } from "./books.js";

// `writing` while the recap call runs in the background. A ready recap is never rewritten.
export const RECAP_STATUSES = ["writing", "ready", "failed"] as const;
export type RecapStatus = (typeof RECAP_STATUSES)[number];

export const RECAP_LIMITS = {
  minMessages: 6,
  maxMessages: 20,
  minPreview: 2,
  maxPreview: 3,
} as const;

// Each finish writes a recap, so finishes are capped per UTC calendar month.
export const CHAPTER_LIMITS = {
  finishedPerMonth: 40,
} as const;

export const RECAP_ERROR_CODES = [
  // Only the next unfinished chapter can be finished.
  "chapter-not-next",
  // Try again is only for a failed recap.
  "recap-not-failed",
  // A chapter's chat opens once its recap is ready.
  "recap-not-ready",
  // Every chapter finish for this month is used.
  "monthly-chapter-limit",
] as const;

export type RecapErrorCode = (typeof RECAP_ERROR_CODES)[number];

// The 429 body for `monthly-chapter-limit`.
export type MonthlyChapterLimitError = {
  code: "monthly-chapter-limit";
  message: string;
  used: number;
  limit: number;
  resetsAt: string;
};

const speaker = z.string().trim().min(1).describe("A name from cast, written exactly as it is there");

export const recapMessageSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("text"),
    from: speaker,
    text: z.string().trim().min(1).describe("One chat message"),
  }),
  z.object({
    kind: z.literal("deleted"),
    from: speaker,
    count: z.number().int().min(1).describe("How many messages they deleted"),
  }),
  z.object({
    kind: z.literal("left"),
    from: speaker,
  }),
]);

export type RecapMessage = z.infer<typeof recapMessageSchema>;

export type RecapTextMessage = Extract<RecapMessage, { kind: "text" }>;

// What the recap call answers. Whether every `from` is in `cast` and every
// `preview` index is a text message is checked after parsing, on the server.
export const recapOutputSchema = z.object({
  cast: z
    .array(z.string().trim().min(1))
    .min(1)
    .describe("Everyone in the chat, the most prominent in the chapter first"),
  messages: z.array(recapMessageSchema).min(RECAP_LIMITS.minMessages).max(RECAP_LIMITS.maxMessages),
  preview: z
    .array(z.number().int().min(0))
    .min(RECAP_LIMITS.minPreview)
    .max(RECAP_LIMITS.maxPreview)
    .describe("Indexes into messages of the best text messages, in order, to tease the recap"),
});

export type RecapOutput = z.infer<typeof recapOutputSchema>;

// GET /books/:bookId/chapters/:chapterId/recap. The recap itself comes once ready.
export type RecapResponse =
  | { status: "writing" | "failed" }
  | { status: "ready"; cast: string[]; messages: RecapMessage[]; preview: number[] };

// A finished chapter's recap on the book page. `preview` is the preview's
// text messages; `cast` orders the avatars.
export type ChapterRecapSummary =
  | { status: "writing" | "failed" }
  | { status: "ready"; cast: string[]; preview: RecapTextMessage[] };

// PATCH /books/:bookId/chapters/:chapterId. Only this state change.
export const finishChapterSchema = z.strictObject({
  finished: z.literal(true),
});

export type FinishChapterRequest = z.infer<typeof finishChapterSchema>;

export type FinishChapterResponse = {
  chapter: BookChapter;
  recap: RecapResponse;
};
