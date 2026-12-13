import type { BookFormat, ChapterLabel } from '@gist/contracts';
import type { PDFDocumentProxy } from 'pdfjs-dist/legacy/build/pdf.mjs';

// A run of text on a PDF page. `y` counts up from the bottom.
export type PdfTextItem = { text: string; y: number; endOfLine: boolean };

export type PdfPageText = { items: PdfTextItem[] };

// Where a piece of a PDF starts: from a bookmark or the AI. Pages are 1-based.
export type BookEntry = {
  heading: string;
  page: number;
  // The vertical position the bookmark points at, when it has one.
  y?: number;
  part?: string;
};

// The two document calls that turn a bookmark into a page.
export type PdfOutlineSource = Pick<PDFDocumentProxy, 'getDestination' | 'getPageIndex'>;

// A bookmark as pdf.js returns it, with its destination already resolved.
export type OutlineNode = {
  heading: string;
  page: number | null;
  y?: number;
  children: OutlineNode[];
};

// A piece the code cut from the book, before labelling.
export type BookPiece = {
  heading: string;
  part?: string;
  text: string;
  // The EPUB section's epub:type, passed to the AI as a hint only.
  hint?: string;
};

export type ChapterDraft = ChapterLabel & {
  position: number;
  heading: string;
  part?: string;
  text: string;
  wordCount: number;
};

export type ReadPath = 'epub' | 'pdf-bookmarks' | 'pdf-ai';

export type FileHints = { title?: string; author?: string };

export type FoundCover = { data: Buffer; mimeType: string };

export type ReadBook = {
  format: BookFormat;
  path: ReadPath;
  pieces: BookPiece[];
  hints: FileHints;
  embeddedCover: FoundCover | null;
};

// The text an EPUB file reads as, cut at the anchors its contents list names.
export type HtmlSection = { text: string; hint?: string };

export type ChapterProgress = {
  finishedAt?: Date;
  marker: string;
  name: string;
};

export type TocEntry = { heading: string; path: string; anchor: string | null; part?: string };

export type HtmlEvent =
  | { kind: 'text'; text: string }
  | { kind: 'break' }
  | { kind: 'anchor'; id: string; hint?: string }
  | { kind: 'type'; value: string };
