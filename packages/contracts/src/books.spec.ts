import { describe, expect, it } from "vitest";
import { addToShelfSchema, bookAnalysisSchema } from "./books.js";

const analysis = {
  title: "Persuasion",
  author: "Jane Austen",
  kind: "fiction",
  genres: ["romance"],
  mood: "wry, quietly hopeful",
  pieces: [
    { index: 0, label: "front-matter" },
    { index: 1, label: "chapter", marker: "Pro", name: "the prologue" },
    { index: 2, label: "chapter", marker: "1", name: "chapter 1" },
  ],
};

const withChapter = (chapter: object) => ({
  ...analysis,
  pieces: [{ index: 0, label: "chapter", ...chapter }],
});

describe("bookAnalysisSchema", () => {
  it("accepts labelled pieces with chapter markers and names", () => {
    expect(bookAnalysisSchema.safeParse(analysis).success).toBe(true);
  });

  it.each([
    ["a marker over 4 characters", withChapter({ marker: "Prolo", name: "the prologue" })],
    ["a chapter without a marker", withChapter({ name: "chapter 1" })],
    ["a chapter without a name", withChapter({ marker: "1" })],
    ["an empty marker", withChapter({ marker: "", name: "chapter 1" })],
    ["no genres", { ...analysis, genres: [] }],
    ["an unknown genre", { ...analysis, genres: ["westerns"] }],
  ])("rejects %s", (_, value) => {
    expect(bookAnalysisSchema.safeParse(value).success).toBe(false);
  });
});

describe("addToShelfSchema", () => {
  it("accepts only the on-shelf status", () => {
    expect(addToShelfSchema.safeParse({ status: "on-shelf" }).success).toBe(true);
  });

  it.each([
    ["another status", { status: "draft" }],
    ["an extra field", { status: "on-shelf", title: "New title" }],
    ["an empty body", {}],
  ])("rejects %s", (_, body) => {
    expect(addToShelfSchema.safeParse(body).success).toBe(false);
  });
});
