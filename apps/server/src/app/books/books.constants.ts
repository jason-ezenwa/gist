import {
  BYTES_PER_MB,
  UPLOAD_MIME_TYPES,
  type UploadPurpose,
} from '@gist/contracts';

const HOUR_MS = 60 * 60 * 1000;

// A draft waits this long for "Add to my shelf" before Mongo's TTL removes it.
export const DRAFT_TTL_MS = 24 * HOUR_MS;

export const COVER_URL_TTL_MS = HOUR_MS;

export const BOOK_UPLOAD_THROTTLE = { limit: 10, ttl: HOUR_MS };

export const BOOK_LIMITS = {
  // Against zip bombs: the sum of an EPUB's declared uncompressed sizes.
  maxUncompressedBytes: 200 * BYTES_PER_MB,
  maxZipEntries: 5_000,
  // Labelling echoes every piece, so more than this can't fit in one answer.
  maxPieces: 400,
  // A PDF without bookmarks longer than this is too long to find sections in.
  maxPagesWithoutBookmarks: 2_000,
  openingLength: 300,
  // A PDF without bookmarks: pages the AI reads in full, then the top lines of every page.
  entryFullPages: 20,
  entryLinesPerPage: 2,
} as const;

export const OPEN_LIBRARY_SEARCH_URL = 'https://openlibrary.org/search.json';
export const OPEN_LIBRARY_COVERS_URL = 'https://covers.openlibrary.org/b/id';
export const OPEN_LIBRARY_TIMEOUT_MS = 3_000;

export const EPUB_CONTAINER_PATH = 'META-INF/container.xml';

export const COVER_PURPOSE: UploadPurpose = 'book-cover';

export const FILE_REF = {
  key: { type: String, required: true },
  mimeType: { type: String, required: true, enum: UPLOAD_MIME_TYPES },
};

export const BLOCK_ELEMENTS = new Set([
  'p', 'div', 'section', 'article', 'aside', 'header', 'footer', 'blockquote',
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'li', 'ul', 'ol', 'br', 'hr', 'tr',
  'table', 'figure', 'figcaption', 'pre', 'body',
]);

export const SKIPPED_ELEMENTS = new Set(['head', 'script', 'style', 'noscript', 'svg']);
