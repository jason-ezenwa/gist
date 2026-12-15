import type { BookAnalysis, ChapterLabel } from '@gist/contracts';
import { parseDocument } from 'htmlparser2';
import type { ChildNode } from 'domhandler';
import { BLOCK_ELEMENTS, SKIPPED_ELEMENTS } from './books.constants';
import type {
  BookEntry,
  BookPiece,
  ChapterDraft,
  ChapterProgress,
  HtmlEvent,
  HtmlSection,
  OutlineNode,
  PdfPageText,
  PdfTextItem,
} from './books.types';

const normalise = (text: string) =>
  text.replace(/\s+/g, ' ').trim().toLowerCase();

export function countWords(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

function itemsToText(items: PdfTextItem[]): string {
  return items
    .map((item) => item.text + (item.endOfLine ? '\n' : ''))
    .join('')
    .replace(/[ \t]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .trim();
}

// Where an entry starts on its page: at its bookmark's position, else where
// its heading appears. Null when the heading isn't on the page.
function splitIndex(
  items: PdfTextItem[],
  entry: BookEntry,
  from: number,
): number | null {
  const { y } = entry;

  if (y !== undefined) {
    const index = items.findIndex((item, i) => i >= from && item.y <= y);

    return index === -1 ? items.length : index;
  }

  const heading = normalise(entry.heading);
  let text = '';
  const starts: number[] = [];

  for (let i = from; i < items.length; i += 1) {
    starts.push(text.length);
    text += `${items[i].text} `;
  }

  // Positions are mapped back onto the raw text, so whitespace must line up.
  const flat = text.toLowerCase().replace(/\s/g, ' ');

  const pattern = new RegExp(
    heading
      .split(' ')
      .map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
      .join('\\s+'),
  );

  const match = pattern.exec(flat);

  if (!match) return null;

  const item = starts.findLastIndex((start) => start <= match.index);

  return from + Math.max(item, 0);
}

// One piece per entry, from its start to the next entry's start: whole pages,
// split only on the page where the next entry begins.
export function cutPdf(pages: PdfPageText[], entries: BookEntry[]): BookPiece[] {
  const collected: string[][] = entries.map(() => []);
  let current = -1;

  pages.forEach((page, pageIndex) => {
    const starting = entries.flatMap((entry, index) =>
      entry.page === pageIndex + 1 ? [index] : [],
    );

    if (starting.length === 0) {
      if (current >= 0) collected[current].push(itemsToText(page.items));
      return;
    }

    // Content order isn't always top to bottom, so a split by position reads
    // the page from the top.
    const items = starting.some((index) => entries[index].y !== undefined)
      ? [...page.items].sort((a, b) => b.y - a.y)
      : page.items;

    // Above an entry's start goes to the piece before. Not found, a first entry
    // takes the page; a later one starts nowhere, so no chapter is lost to it.
    const bounds: (number | null)[] = [];
    let from = 0;

    starting.forEach((index, k) => {
      const found = splitIndex(items, entries[index], from);
      const bound = found ?? (k === 0 ? 0 : null);
      bounds.push(bound);
      if (bound !== null) from = bound;
    });

    const located = bounds.flatMap((bound) => (bound === null ? [] : [bound]));
    if (current >= 0) collected[current].push(itemsToText(items.slice(0, located[0])));

    starting.forEach((index, k) => {
      const bound = bounds[k];
      if (bound === null) return;

      const next = bounds.slice(k + 1).find((later) => later !== null);
      collected[index].push(itemsToText(items.slice(bound, next ?? items.length)));
    });

    current = starting[starting.length - 1];
  });

  return entries.flatMap((entry, index) => {
    const text = collected[index].filter(Boolean).join('\n\n');
    if (!text) return [];

    return [
      { heading: entry.heading, text, ...(entry.part && { part: entry.part }) },
    ];
  });
}

// Flattened bookmarks, children keeping their parent's heading as part, in page order.
export function entriesFromOutline(nodes: OutlineNode[]): BookEntry[] {
  const flatten = (list: OutlineNode[], part?: string): BookEntry[] =>
    list.flatMap((node) => [
      ...(node.page === null
        ? []
        : [
            {
              heading: node.heading,
              page: node.page,
              ...(node.y !== undefined && { y: node.y }),
              ...(part && { part }),
            },
          ]),
      ...flatten(node.children, node.heading),
    ]);

  return flatten(nodes).sort(
    (a, b) =>
      a.page - b.page ||
      (a.y !== undefined && b.y !== undefined ? b.y - a.y : 0),
  );
}

// Reads XHTML into text runs, paragraph breaks and the places ids sit.
function htmlEvents(html: string): HtmlEvent[] {
  const events: HtmlEvent[] = [];
  const types: string[] = [];

  const walk = (nodes: ChildNode[]) => {
    for (const node of nodes) {
      if (node.type === 'text') {
        events.push({ kind: 'text', text: node.data });
        continue;
      }

      if (node.type !== 'tag') continue;

      const name = node.name.toLowerCase();
      if (SKIPPED_ELEMENTS.has(name)) continue;

      const type = node.attribs['epub:type'];

      if (node.attribs.id) {
        events.push({
          kind: 'anchor',
          id: node.attribs.id,
          hint: type ?? types[types.length - 1],
        });
      }

      if (type) events.push({ kind: 'type', value: type });

      const block = BLOCK_ELEMENTS.has(name);
      if (block) events.push({ kind: 'break' });
      if (type) types.push(type);
      walk(node.children);
      if (type) types.pop();
      if (block) events.push({ kind: 'break' });
    }
  };

  walk(
    parseDocument(html, { decodeEntities: true, recognizeSelfClosing: true })
      .children,
  );

  return events;
}

function eventsToSection(events: HtmlEvent[], hint?: string): HtmlSection {
  const paragraphs: string[] = [];
  let paragraph = '';
  let sectionHint = hint;

  const flush = () => {
    const text = paragraph.replace(/\s+/g, ' ').trim();
    if (text) paragraphs.push(text);
    paragraph = '';
  };

  for (const event of events) {
    if (event.kind === 'text') paragraph += event.text;
    else if (event.kind === 'break') flush();
    else if (event.kind === 'type') sectionHint ??= event.value;
  }

  flush();

  return {
    text: paragraphs.join('\n\n'),
    ...(sectionHint && { hint: sectionHint }),
  };
}

// Cuts one EPUB file at the anchors its contents list points to. A null
// anchor starts at the top of the file. Each section runs to the next anchor.
export function cutHtml(html: string, anchors: (string | null)[]): HtmlSection[] {
  const events = htmlEvents(html);

  const starts = anchors.map((anchor) => {
    if (anchor === null) return { index: 0, hint: undefined };

    const index = events.findIndex(
      (event) => event.kind === 'anchor' && event.id === anchor,
    );

    const found = events[index];

    return index === -1
      ? null
      : { index, hint: found.kind === 'anchor' ? found.hint : undefined };
  });

  return starts.map((start, i) => {
    // A start shared with a later entry goes to that one: contents lists
    // name a part before the chapter that opens it.
    const shared = starts
      .slice(i + 1)
      .some((later) => later?.index === start?.index);

    if (!start || shared) return { text: '' };

    const end = Math.min(
      ...starts.flatMap((other) =>
        other && other.index > start.index ? [other.index] : [],
      ),
      events.length,
    );

    return eventsToSection(events.slice(start.index, end), start.hint);
  });
}

// Chapters numbered in reading order; one with no part takes the part before it.
export function selectChapters(
  pieces: BookPiece[],
  analysis: BookAnalysis,
): ChapterDraft[] {
  let part: string | undefined;
  let position = 0;

  return [...analysis.pieces]
    .sort((a, b) => a.index - b.index)
    .flatMap((label) => {
      const piece = pieces[label.index];

      if (label.label === 'part') part = piece.heading;
      if (label.label !== 'chapter') return [];

      position += 1;
      const chapterPart = piece.part ?? part;

      return [
        {
          position,
          marker: label.marker,
          name: label.name,
          heading: piece.heading,
          ...(chapterPart && { part: chapterPart }),
          text: piece.text,
          wordCount: countWords(piece.text),
        },
      ];
    });
}

// `chapters` must be in reading order.
export function summariseProgress(chapters: ChapterProgress[]): {
  finishedCount: number;
  nextChapter: ChapterLabel | null;
} {
  const next = chapters.find((chapter) => !chapter.finishedAt);

  return {
    finishedCount: chapters.filter((chapter) => chapter.finishedAt).length,
    nextChapter: next ? { marker: next.marker, name: next.name } : null,
  };
}

// Chapters are finished in reading order: only the first unfinished one can be.
export function isNextToFinish(
  chapters: { id: string; finishedAt?: Date }[],
  chapterId: string,
): boolean {
  return chapters.find((chapter) => !chapter.finishedAt)?.id === chapterId;
}

export function pageText(page: PdfPageText): string {
  return itemsToText(page.items);
}

// The first pages in full, then the top lines of every page, each tagged with its real page.
export function entriesPromptText(
  pages: PdfPageText[],
  fullPages: number,
  linesPerPage: number,
): string {
  const lines = pages.map((page) => pageText(page).split('\n').filter(Boolean));
  const tag = (pageIndex: number, line: string) => `[p${pageIndex + 1}] ${line}`;

  const opening = lines
    .slice(0, fullPages)
    .flatMap((pageLines, i) => pageLines.map((line) => tag(i, line)));

  const tops = lines.map((pageLines, i) =>
    tag(i, pageLines.slice(0, linesPerPage).join('  ')),
  );

  return `First pages in full:\n${opening.join('\n')}\n\nTop lines of every page:\n${tops.join('\n')}`;
}

// A path inside an EPUB, from an href relative to the file that holds it.
export function resolveEpubHref(
  fromFile: string,
  href: string,
): { path: string; anchor: string | null } {
  const [rawPath, rawAnchor] = href.split('#');
  const base = fromFile.split('/').slice(0, -1);
  const segments = rawPath ? [...base, ...rawPath.split('/')] : fromFile.split('/');

  const resolved: string[] = [];

  for (const segment of segments) {
    const decoded = safeDecode(segment);

    if (decoded === '..') resolved.pop();
    else if (decoded !== '.' && decoded !== '') resolved.push(decoded);
  }

  return {
    path: resolved.join('/'),
    anchor: rawAnchor ? safeDecode(rawAnchor) : null,
  };
}

function safeDecode(text: string): string {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}

export function openingOf(text: string, length: number): string {
  return text.replace(/\s+/g, ' ').trim().slice(0, length);
}
