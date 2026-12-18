import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import {
  CHAPTER_LIMITS,
  UPLOAD_PURPOSES,
  type AddBookResponse,
  type BookChapter,
  type BookDetail,
  type BookFormat,
  type FinishChapterResponse,
  type LabelPiecesInput,
  type ShelfBook,
  type UploadedFileRef,
  type UploadPurpose,
} from '@gist/contracts';
import { createHash } from 'crypto';
import { unzipSync } from 'fflate';
import { parseDocument } from 'htmlparser2';
import type { Element } from 'domhandler';
import { Connection, Model, Types } from 'mongoose';
import { isDuplicateKeyError } from '../../lib/mongo-errors/mongo-errors';
import { errorName } from '../common/error-name';
import { parseObjectId } from '../common/object-id';
import { StorageService } from '../storage/storage.service';
import type { StorageStage, UploadFile } from '../storage/storage.types';
import {
  assertAllowedUpload,
  buildStorageFolder,
} from '../storage/storage.utils';
import { SessionsService } from '../sessions/sessions.service';
import { monthlyPeriod } from '../sessions/sessions.utils';
import { AnalysisService } from './analysis/analysis.service';
import { Book, BookDocument } from './book.schema';
import {
  BOOK_LIMITS,
  COVER_PURPOSE,
  DRAFT_TTL_MS,
  EPUB_CONTAINER_PATH,
  OPEN_LIBRARY_COVERS_URL,
  OPEN_LIBRARY_SEARCH_URL,
  OPEN_LIBRARY_TIMEOUT_MS,
} from './books.constants';
import {
  alreadyOnShelf,
  bookNotFound,
  bookProcessingFailed,
  bookUnreadable,
  BookUnreadableError,
} from './books.errors';
import type {
  BookPiece,
  ChapterDraft,
  FileHints,
  FoundCover,
  OutlineNode,
  PdfOutlineSource,
  PdfPageText,
  ReadBook,
  TocEntry,
} from './books.types';
import {
  cutHtml,
  cutPdf,
  entriesFromOutline,
  entriesPromptText,
  isNextToFinish,
  openingOf,
  pageText,
  resolveEpubHref,
  selectChapters,
  summariseProgress,
  countWords,
} from './books.utils';
import { Chapter, ChapterDocument } from './chapter.schema';
import { ReadingService } from './reading.service';
import {
  monthlyChapterLimitError,
  recapError,
} from './recaps/recaps.errors';
import { RecapsService } from './recaps/recaps.service';
import { toRecapResponse, toRecapSummary } from './recaps/recaps.utils';

function chapterNotNext() {
  return recapError('chapter-not-next', 'Finish the chapters in order');
}

// Elements by local name (namespace prefix dropped), in document order.
function elementsByName(root: { children: unknown[] }, name: string): Element[] {
  const found: Element[] = [];

  const walk = (nodes: unknown[]) => {
    for (const node of nodes as Element[]) {
      if (node.type !== 'tag') continue;
      if (node.name.split(':').pop()?.toLowerCase() === name) found.push(node);
      walk(node.children);
    }
  };

  walk(root.children);

  return found;
}

function textOf(node: { children?: unknown[]; data?: string }): string {
  if (typeof node.data === 'string') return node.data;

  return (node.children ?? [])
    .map((child) => textOf(child as typeof node))
    .join('')
    .replace(/\s+/g, ' ')
    .trim();
}

const firstText = (root: { children: unknown[] }, name: string) => {
  const text = elementsByName(root, name).map(textOf).find(Boolean);
  return text || undefined;
};

const parseXml = (text: string) => parseDocument(text, { xmlMode: true });

// A node's child elements, optionally only those with this name.
function childElements(node: Element, name?: string): Element[] {
  return node.children.filter(
    (child): child is Element =>
      child.type === 'tag' &&
      (name === undefined || (child as Element).name.toLowerCase() === name),
  );
}

@Injectable()
export class BooksService {
  private readonly logger = new Logger(BooksService.name);

  constructor(
    @InjectConnection() private readonly connection: Connection,
    @InjectModel(Book.name) private readonly bookModel: Model<BookDocument>,
    @InjectModel(Chapter.name)
    private readonly chapterModel: Model<ChapterDocument>,
    private readonly storageService: StorageService,
    private readonly analysisService: AnalysisService,
    private readonly readingService: ReadingService,
    private readonly recapsService: RecapsService,
    private readonly sessionsService: SessionsService,
  ) {}

  // A draft for the preview. A file already on the shelf costs nothing.
  async addBookDraft(userId: string, file: UploadFile): Promise<AddBookResponse> {
    const startedAt = Date.now();
    const mimeType = assertAllowedUpload('book', file.mimetype, file.size);

    const user = new Types.ObjectId(userId);
    const fileHash = createHash('sha256').update(file.buffer).digest('hex');

    const onShelf = await this.findOnShelf(user, fileHash);

    if (onShelf) {
      this.logger.log('Book already on shelf', { userId, bookId: onShelf.id });
      return { result: 'already-on-shelf', bookId: onShelf.id };
    }

    const format: BookFormat = mimeType === 'application/pdf' ? 'pdf' : 'epub';
    // Runs while the book is read. A copy left by a failed read expires with pending/.
    const fileKeyUpload = this.uploadBookFile(userId, file);
    const read = await this.readBook(userId, format, file.buffer);

    const analysis = await this.analysisService.labelPieces(
      this.labelPiecesInput(read, file.originalname),
    );

    if (!analysis.ok) {
      if (analysis.reason === 'no-chapters') {
        this.logger.warn('Book unreadable', { userId, format, reason: 'no-chapters' });
        throw bookUnreadable();
      }

      throw bookProcessingFailed();
    }

    const fileKey = await fileKeyUpload;
    if (!fileKey) throw bookProcessingFailed();

    // Title and author come from the AI: file metadata is often wrong.
    const { title, author } = analysis.value;
    const cover = read.embeddedCover ?? (await this.lookupCover(title, author));
    const coverKey = cover ? await this.saveCover(userId, cover) : undefined;

    const chapters = selectChapters(read.pieces, analysis.value);

    const book = new Book();
    book.user = user;
    book.status = 'draft';
    book.expiresAt = new Date(Date.now() + DRAFT_TTL_MS);

    book.title = title;
    book.author = author;
    book.kind = analysis.value.kind;
    book.genres = [...new Set(analysis.value.genres)];
    book.mood = analysis.value.mood;

    book.format = format;
    book.fileKey = fileKey;
    book.fileHash = fileHash;
    if (coverKey) book.coverKey = coverKey;

    book.chapterCount = chapters.length;

    const saved = await this.saveDraft(book, chapters);

    this.logger.log('Book draft created', {
      userId,
      bookId: saved.id,
      format,
      path: read.path,
      pieceCount: read.pieces.length,
      chapterCount: chapters.length,
      durationMs: Date.now() - startedAt,
    });

    return {
      result: 'draft',
      book: {
        id: saved.id,
        title: saved.title,
        author: saved.author,
        chapterCount: saved.chapterCount,
        coverUrl: await this.readingService.coverUrl(saved),
        chapters: chapters.map(({ marker, name }) => ({ marker, name })),
      },
    };
  }

  // "Add to my shelf": moves the files out of pending/ and ends the expiry.
  async addToShelf(userId: string, bookId: string): Promise<ShelfBook> {
    const book = await this.findOwned(userId, bookId);

    if (!book || (book.expiresAt && book.expiresAt.getTime() <= Date.now())) {
      throw bookNotFound();
    }

    if (book.status === 'on-shelf') return this.toShelfBook(book);

    const duplicate = await this.findOnShelf(book.user, book.fileHash);
    if (duplicate) throw alreadyOnShelf(duplicate.id);

    await this.commitFiles(userId, book);

    try {
      await this.connection.transaction(async (session) => {
        await this.chapterModel.updateMany(
          { book: book._id },
          { $unset: { expiresAt: 1 } },
          { session },
        );

        book.status = 'on-shelf';
        book.addedToShelfAt = new Date();
        book.expiresAt = undefined;
        await book.save({ session });
      });
    } catch (error) {
      if (!isDuplicateKeyError(error)) throw error;

      // The same file reached the shelf meanwhile: this draft's copies go.
      await this.deleteFiles(this.filePaths(book, 'users'));
      const winner = await this.findOnShelf(book.user, book.fileHash);
      throw alreadyOnShelf(winner?.id ?? bookId);
    }

    this.logger.log('Book added to shelf', { userId, bookId: book.id });

    return this.toShelfBook(book);
  }

  // Reading now first: latest chapter finished, then latest added.
  async listShelf(userId: string): Promise<ShelfBook[]> {
    const books = await this.bookModel
      .find({ user: new Types.ObjectId(userId), status: 'on-shelf' })
      .sort({ lastChapterFinishedAt: -1, addedToShelfAt: -1, _id: -1 });

    const chapters = await this.chapterModel
      .find(
        { book: { $in: books.map((book) => book._id) } },
        { book: 1, marker: 1, name: 1, finishedAt: 1, position: 1 },
      )
      .sort({ book: 1, position: 1 })
      .lean();

    const byBook = new Map<string, typeof chapters>();

    for (const chapter of chapters) {
      const key = chapter.book.toString();
      const list = byBook.get(key) ?? [];
      list.push(chapter);
      byBook.set(key, list);
    }

    return Promise.all(
      books.map((book) => this.toShelfBook(book, byBook.get(book.id) ?? [])),
    );
  }

  async getBook(userId: string, bookId: string): Promise<BookDetail> {
    const book = await this.readingService.findBook(userId, bookId);

    const chapters = await this.chapterModel
      .find({ book: book._id }, { text: 0 })
      .sort({ position: 1 })
      .lean();

    const recaps = await this.recapsService.summaries(
      chapters.filter((chapter) => chapter.finishedAt).map((chapter) => chapter._id),
    );

    return {
      ...(await this.toShelfBook(book, chapters)),
      chapters: chapters.map((chapter) =>
        this.toBookChapter(chapter, recaps.get(chapter._id.toString()) ?? null),
      ),
    };
  }

  // "I've finished …": only the next unfinished chapter, and its recap starts
  // writing once the finish is saved.
  async finishChapter(
    userId: string,
    bookId: string,
    chapterId: string,
  ): Promise<FinishChapterResponse> {
    const { book, chapter } = await this.readingService.findChapter(
      userId,
      bookId,
      chapterId,
    );

    const chapters = await this.chapterModel
      .find({ book: book._id }, { finishedAt: 1 })
      .sort({ position: 1 })
      .lean();

    const next = isNextToFinish(
      chapters.map(({ _id, finishedAt }) => ({ id: _id.toString(), finishedAt })),
      chapter._id.toString(),
    );

    if (!next) throw chapterNotNext();

    await this.assertUnderMonthlyCap(userId);

    const finishedAt = new Date();

    const recap = await this.connection.transaction(async (session) => {
      // Of two finishes at once, only one sets it.
      const { modifiedCount } = await this.chapterModel.updateOne(
        { _id: chapter._id, finishedAt: { $exists: false } },
        { $set: { finishedAt } },
        { session },
      );

      if (modifiedCount === 0) throw chapterNotNext();

      await this.bookModel.updateOne(
        { _id: book._id },
        { $set: { lastChapterFinishedAt: finishedAt } },
        { session },
      );

      return this.recapsService.create(chapter, session);
    });

    this.logger.log('Chapter finished', {
      userId,
      bookId: book.id,
      chapterId: chapter._id.toString(),
    });

    this.recapsService.startWriting(recap);

    return {
      chapter: this.toBookChapter({ ...chapter, finishedAt }, toRecapSummary(recap)),
      recap: toRecapResponse(recap),
    };
  }

  // Each finish writes a recap, so finishes are capped per calendar month.
  private async assertUnderMonthlyCap(userId: string): Promise<void> {
    const { start, resetsAt } = monthlyPeriod(new Date());
    const used = await this.readingService.countFinishedSince(userId, start);
    const limit = CHAPTER_LIMITS.finishedPerMonth;

    if (used < limit) return;

    this.logger.warn('Monthly chapter limit reached', { userId, used, limit });

    throw monthlyChapterLimitError({
      used,
      limit,
      resetsAt: resetsAt.toISOString(),
    });
  }

  // "Remove from shelf": the book with everything about it, then its files.
  async removeBook(userId: string, bookId: string): Promise<void> {
    const book = await this.readingService.findBook(userId, bookId);

    await this.connection.transaction(async (session) => {
      await this.sessionsService.removeForBook(book._id, session);
      await this.recapsService.removeForBook(book._id, session);
      await this.chapterModel.deleteMany({ book: book._id }, { session });
      await this.bookModel.deleteOne({ _id: book._id }, { session });
    });

    await this.deleteFiles(this.filePaths(book, 'users'));

    this.logger.log('Book removed', { userId, bookId: book.id });
  }

  private toBookChapter(
    chapter: Omit<Chapter, 'text'> & { _id: Types.ObjectId },
    recap: BookChapter['recap'],
  ): BookChapter {
    return {
      id: chapter._id.toString(),
      position: chapter.position,
      marker: chapter.marker,
      name: chapter.name,
      heading: chapter.heading,
      part: chapter.part ?? null,
      finishedAt: chapter.finishedAt?.toISOString() ?? null,
      recap: chapter.finishedAt ? recap : null,
    };
  }

  private findOnShelf(user: Types.ObjectId, fileHash: string) {
    return this.bookModel.findOne({ user, fileHash, status: 'on-shelf' }, { _id: 1 });
  }

  private async uploadBookFile(
    userId: string,
    file: UploadFile,
  ): Promise<UploadedFileRef | null> {
    try {
      return await this.storageService.uploadPending(userId, 'book', file);
    } catch (error) {
      this.logger.error('Book upload failed', { userId, error: errorName(error) });
      return null;
    }
  }

  // No pieces, or too many to label in one call, means the file is the problem.
  private async readBook(
    userId: string,
    format: BookFormat,
    buffer: Buffer,
  ): Promise<ReadBook> {
    let reason: string | null = null;
    let read: ReadBook | null = null;

    try {
      read = format === 'epub' ? await this.readEpub(buffer) : await this.readPdf(buffer);

      if (read.pieces.length === 0) reason = 'no-pieces';
      else if (read.pieces.length > BOOK_LIMITS.maxPieces) reason = 'too-many-pieces';
    } catch (error) {
      if (!(error instanceof BookUnreadableError)) throw error;
      reason = error.reason;
    }

    if (reason || !read) {
      this.logger.warn('Book unreadable', { userId, format, reason });
      throw bookUnreadable();
    }

    return read;
  }

  private labelPiecesInput(read: ReadBook, fileName: string): LabelPiecesInput {
    return {
      ...(read.hints.title && { fileTitle: read.hints.title }),
      ...(read.hints.author && { fileAuthor: read.hints.author }),
      fileName,
      pieces: read.pieces.map((piece, index) => ({
        index,
        heading: piece.heading,
        ...(piece.part && { part: piece.part }),
        wordCount: countWords(piece.text),
        opening: openingOf(piece.text, BOOK_LIMITS.openingLength),
        ...(piece.hint && { hint: piece.hint }),
      })),
    };
  }

  // The book and its chapters together, or neither.
  private saveDraft(book: Book, chapters: ChapterDraft[]): Promise<BookDocument> {
    return this.connection.transaction(async (session) => {
      const saved = await new this.bookModel(book).save({ session });

      await this.chapterModel.insertMany(
        chapters.map((draft) => {
          const chapter = new Chapter();
          chapter.book = saved._id;
          chapter.user = book.user;

          chapter.position = draft.position;
          chapter.marker = draft.marker;
          chapter.name = draft.name;
          chapter.heading = draft.heading;
          if (draft.part) chapter.part = draft.part;

          chapter.text = draft.text;
          chapter.wordCount = draft.wordCount;
          chapter.expiresAt = book.expiresAt;

          return chapter;
        }),
        { session },
      );

      return saved;
    });
  }

  private filePaths(book: BookDocument, stage: StorageStage): string[] {
    return [
      this.storedPath(stage, book, 'book', book.fileKey),
      ...(book.coverKey ? [this.storedPath(stage, book, COVER_PURPOSE, book.coverKey)] : []),
    ];
  }

  // The record is gone either way; a failed delete is logged by storage.
  private async deleteFiles(paths: string[]): Promise<void> {
    await Promise.allSettled(paths.map((path) => this.storageService.delete(path)));
  }

  private async findOwned(userId: string, bookId: string): Promise<BookDocument | null> {
    const id = parseObjectId(bookId);

    return id
      ? this.bookModel.findOne({ _id: id, user: new Types.ObjectId(userId) })
      : null;
  }

  private async commitFiles(userId: string, book: BookDocument): Promise<void> {
    try {
      await Promise.all([
        this.storageService.commit(userId, 'book', book.fileKey),
        book.coverKey
          ? this.storageService.commit(userId, COVER_PURPOSE, book.coverKey)
          : null,
      ]);
    } catch (error) {
      // The pending file is gone: the draft has expired.
      if (error instanceof NotFoundException) throw bookNotFound();
      throw bookProcessingFailed();
    }
  }

  private storedPath(
    stage: StorageStage,
    book: BookDocument,
    purpose: UploadPurpose,
    ref: UploadedFileRef,
  ): string {
    return `${buildStorageFolder(stage, book.user.toString(), purpose)}/${ref.key}`;
  }

  private async toShelfBook(
    book: BookDocument,
    chapters?: { marker: string; name: string; finishedAt?: Date }[],
  ): Promise<ShelfBook> {
    const progress = summariseProgress(
      chapters ??
        (await this.chapterModel
          .find({ book: book._id }, { marker: 1, name: 1, finishedAt: 1 })
          .sort({ position: 1 })
          .lean()),
    );

    return {
      id: book.id,
      title: book.title,
      author: book.author,
      coverUrl: await this.readingService.coverUrl(book),
      chapterCount: book.chapterCount,
      ...progress,
    };
  }

  private async saveCover(
    userId: string,
    cover: FoundCover,
  ): Promise<UploadedFileRef | undefined> {
    try {
      return await this.storageService.savePending(
        userId,
        COVER_PURPOSE,
        cover.data,
        cover.mimeType,
      );
    } catch {
      throw bookProcessingFailed();
    }
  }

  // Sends only the title and author. Any failure means the generated cover.
  private async lookupCover(title: string, author?: string): Promise<FoundCover | null> {
    try {
      const search = new URLSearchParams({
        title,
        ...(author && { author }),
        limit: '1',
        fields: 'cover_i',
      });

      const found = await fetch(`${OPEN_LIBRARY_SEARCH_URL}?${search}`, {
        signal: AbortSignal.timeout(OPEN_LIBRARY_TIMEOUT_MS),
      });

      if (!found.ok) {
        this.logger.warn('Open Library failed', { status: found.status });
        return null;
      }

      const { docs } = (await found.json()) as { docs?: { cover_i?: number }[] };
      const coverId = docs?.[0]?.cover_i;
      if (!coverId) return null;

      const image = await fetch(
        `${OPEN_LIBRARY_COVERS_URL}/${coverId}-L.jpg?default=false`,
        { signal: AbortSignal.timeout(OPEN_LIBRARY_TIMEOUT_MS) },
      );

      if (!image.ok) {
        this.logger.warn('Open Library failed', { status: image.status });
        return null;
      }

      return this.acceptCover(
        Buffer.from(await image.arrayBuffer()),
        image.headers.get('content-type')?.split(';')[0] ?? 'image/jpeg',
      );
    } catch (error) {
      this.logger.warn('Open Library failed', { status: errorName(error) });
      return null;
    }
  }

  // A cover we can store, or none.
  private acceptCover(data: Buffer, mimeType: string): FoundCover | null {
    const type = mimeType === 'image/jpg' ? 'image/jpeg' : mimeType;
    const config = UPLOAD_PURPOSES[COVER_PURPOSE];
    const allowed = (config.mimeTypes as readonly string[]).includes(type);

    return allowed && data.length > 0 && data.length <= config.maxBytes
      ? { data, mimeType: type }
      : null;
  }

  private async readEpub(buffer: Buffer): Promise<ReadBook> {
    const files = this.unzipEpub(buffer);

    const readText = (path: string) => {
      const data = files[path];
      return data ? Buffer.from(data).toString('utf8') : null;
    };

    const container = readText(EPUB_CONTAINER_PATH);

    const opfPath = container
      ? elementsByName(parseXml(container), 'rootfile')[0]?.attribs['full-path']
      : undefined;

    const opfText = opfPath ? readText(opfPath) : null;
    if (!opfPath || !opfText) throw new BookUnreadableError('no-package');

    const opf = parseXml(opfText);

    const manifest = new Map(
      elementsByName(opf, 'item').map((item) => [
        item.attribs.id,
        {
          path: resolveEpubHref(opfPath, item.attribs.href ?? '').path,
          mediaType: item.attribs['media-type'] ?? '',
          properties: (item.attribs.properties ?? '').split(/\s+/),
        },
      ]),
    );

    const spine = elementsByName(opf, 'itemref')
      .map((ref) => manifest.get(ref.attribs.idref)?.path)
      .filter((path): path is string => Boolean(path && files[path]));

    const title = firstText(opf, 'title');
    const author = firstText(opf, 'creator');
    const hints: FileHints = { ...(title && { title }), ...(author && { author }) };

    const toc = this.epubToc([...manifest.values()], readText);
    const pieces = this.cutEpub(spine, toc, readText);

    const coverId = elementsByName(opf, 'meta').find(
      (meta) => meta.attribs.name === 'cover',
    )?.attribs.content;

    const coverItem =
      [...manifest.values()].find((item) => item.properties.includes('cover-image')) ??
      (coverId ? manifest.get(coverId) : undefined);

    const coverData = coverItem && files[coverItem.path];

    return {
      format: 'epub',
      path: 'epub',
      pieces,
      hints,
      embeddedCover:
        coverItem && coverData
          ? this.acceptCover(Buffer.from(coverData), coverItem.mediaType)
          : null,
    };
  }

  // Refuses archives whose declared contents are too large, against zip bombs.
  private unzipEpub(buffer: Buffer): Record<string, Uint8Array> {
    let total = 0;
    let entries = 0;
    let tooLarge = false;

    try {
      const files = unzipSync(new Uint8Array(buffer), {
        filter: (file) => {
          total += file.originalSize;
          entries += 1;

          tooLarge ||=
            total > BOOK_LIMITS.maxUncompressedBytes ||
            entries > BOOK_LIMITS.maxZipEntries;

          return !tooLarge;
        },
      });

      if (tooLarge) throw new BookUnreadableError('too-large-uncompressed');

      return files;
    } catch (error) {
      if (error instanceof BookUnreadableError) throw error;
      throw new BookUnreadableError('invalid-zip');
    }
  }

  // The contents list: EPUB 3's nav document, or else EPUB 2's NCX.
  private epubToc(
    items: { path: string; mediaType: string; properties: string[] }[],
    readText: (path: string) => string | null,
  ): TocEntry[] {
    const nav = items.find((item) => item.properties.includes('nav'));
    const navText = nav ? readText(nav.path) : null;
    const fromNav = nav && navText ? this.tocFromNav(nav.path, navText) : [];
    if (fromNav.length > 0) return fromNav;

    const ncx = items.find((item) => item.mediaType === 'application/x-dtbncx+xml');
    const ncxText = ncx ? readText(ncx.path) : null;

    return ncx && ncxText ? this.tocFromNcx(ncx.path, ncxText) : [];
  }

  private tocFromNav(path: string, text: string): TocEntry[] {
    const navs = elementsByName(parseXml(text), 'nav');

    const toc =
      navs.find((nav) => (nav.attribs['epub:type'] ?? '').includes('toc')) ?? navs[0];

    const list = toc ? elementsByName(toc, 'ol')[0] : undefined;

    const walk = (ol: Element, part?: string): TocEntry[] =>
      childElements(ol, 'li').flatMap((li) => {
        const label = childElements(li).find((child) =>
          ['a', 'span'].includes(child.name.toLowerCase()),
        );

        const heading = label ? textOf(label) : '';
        const href = label?.attribs.href;
        const nested = childElements(li, 'ol')[0];

        return [
          ...(href ? [{ heading, ...resolveEpubHref(path, href), ...(part && { part }) }] : []),
          ...(nested ? walk(nested, heading || part) : []),
        ];
      });

    return list ? walk(list) : [];
  }

  private tocFromNcx(path: string, text: string): TocEntry[] {
    const walk = (points: Element[], part?: string): TocEntry[] =>
      points.flatMap((point) => {
        const label = childElements(point, 'navlabel')[0];
        const src = childElements(point, 'content')[0]?.attribs.src;
        const heading = label ? textOf(label) : '';

        return [
          ...(src ? [{ heading, ...resolveEpubHref(path, src), ...(part && { part }) }] : []),
          ...walk(childElements(point, 'navpoint'), heading || part),
        ];
      });

    const navMap = elementsByName(parseXml(text), 'navmap')[0];

    return navMap ? walk(childElements(navMap, 'navpoint')) : [];
  }

  // Walks the spine in reading order. Each contents entry starts a piece; a
  // spine file with no entry of its own continues the piece before it.
  private cutEpub(
    spine: string[],
    toc: TocEntry[],
    readText: (path: string) => string | null,
  ): BookPiece[] {
    const entries = toc.length
      ? toc
      : spine.map((path) => ({ heading: '', path, anchor: null }) as TocEntry);

    const texts: string[][] = entries.map(() => []);
    const hints: (string | undefined)[] = entries.map(() => undefined);
    let current = -1;

    for (const path of spine) {
      const html = readText(path);
      if (!html) continue;

      const here = entries.flatMap((entry, index) => (entry.path === path ? [index] : []));
      const leadNeeded = here.length === 0 || entries[here[0]].anchor !== null;

      const anchors = [
        ...(leadNeeded ? [null] : []),
        ...here.map((index) => entries[index].anchor),
      ];

      const sections = cutHtml(html, anchors);
      const owners = [...(leadNeeded ? [current] : []), ...here];

      sections.forEach((section, i) => {
        const owner = owners[i];
        if (owner < 0) return;
        if (section.text) texts[owner].push(section.text);
        hints[owner] ??= section.hint;
      });

      if (here.length) current = here[here.length - 1];
    }

    return entries.flatMap((entry, index) => {
      const text = texts[index].join('\n\n');
      if (!text) return [];

      return [
        {
          heading: entry.heading || text.split('\n')[0].slice(0, 80),
          text,
          ...(entry.part && { part: entry.part }),
          ...(hints[index] && { hint: hints[index] }),
        },
      ];
    });
  }

  private async readPdf(buffer: Buffer): Promise<ReadBook> {
    const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');

    const task = pdfjs.getDocument({
      data: new Uint8Array(buffer),
      disableFontFace: true,
      useSystemFonts: false,
      verbosity: pdfjs.VerbosityLevel.ERRORS,
    });

    let doc: Awaited<typeof task.promise>;

    try {
      doc = await task.promise;
    } catch {
      await task.destroy();
      throw new BookUnreadableError('invalid-pdf');
    }

    try {
      const pages: PdfPageText[] = [];

      for (let number = 1; number <= doc.numPages; number += 1) {
        const page = await doc.getPage(number);
        const content = await page.getTextContent();

        pages.push({
          items: content.items.flatMap((item) =>
            'str' in item
              ? [{ text: item.str, y: item.transform[5] as number, endOfLine: item.hasEOL }]
              : [],
          ),
        });

        page.cleanup();
      }

      if (pages.every((page) => !pageText(page))) {
        throw new BookUnreadableError('no-text');
      }

      const { info } = (await doc.getMetadata()) as {
        info: { Title?: unknown; Author?: unknown };
      };

      const hint = (value: unknown) =>
        typeof value === 'string' && value.trim() ? value.trim() : undefined;

      const title = hint(info.Title);
      const author = hint(info.Author);
      const hints: FileHints = { ...(title && { title }), ...(author && { author }) };

      const outline = await this.resolveOutline(doc, (await doc.getOutline()) ?? []);
      const bookmarks = entriesFromOutline(outline);

      // One bookmark per page or section is too many to label: read it as if it had none.
      if (bookmarks.length > 0 && bookmarks.length <= BOOK_LIMITS.maxPieces) {
        return {
          format: 'pdf',
          path: 'pdf-bookmarks',
          pieces: cutPdf(pages, bookmarks),
          hints,
          embeddedCover: null,
        };
      }

      if (doc.numPages > BOOK_LIMITS.maxPagesWithoutBookmarks) {
        throw new BookUnreadableError('too-many-pages');
      }

      const found = await this.analysisService.askAiForEntries(
        entriesPromptText(pages, BOOK_LIMITS.entryFullPages, BOOK_LIMITS.entryLinesPerPage),
        doc.numPages,
      );

      if (!found.ok) throw bookProcessingFailed();

      return {
        format: 'pdf',
        path: 'pdf-ai',
        pieces: cutPdf(pages, found.value),
        hints,
        embeddedCover: null,
      };
    } finally {
      await task.destroy();
    }
  }

  // pdf.js bookmarks with each destination turned into a page and position.
  private async resolveOutline(
    doc: PdfOutlineSource,
    items: { title: string; dest: string | unknown[] | null; items: unknown[] }[],
  ): Promise<OutlineNode[]> {
    return Promise.all(
      items.map(async (item) => {
        let page: number | null = null;
        let y: number | undefined;

        try {
          const dest =
            typeof item.dest === 'string' ? await doc.getDestination(item.dest) : item.dest;

          if (dest && dest.length > 0) {
            const target = dest[0];

            page =
              typeof target === 'number' ? target + 1 : (await doc.getPageIndex(target)) + 1;

            const mode = (dest[1] as { name?: string } | undefined)?.name;

            const top =
              mode === 'XYZ' ? dest[3] : mode === 'FitH' || mode === 'FitBH' ? dest[2] : null;

            if (typeof top === 'number') y = top;
          }
        } catch {
          page = null;
        }

        return {
          heading: item.title.trim(),
          page,
          ...(y !== undefined && { y }),
          children: await this.resolveOutline(doc, item.items as typeof items),
        };
      }),
    );
  }
}
