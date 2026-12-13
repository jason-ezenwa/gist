import { strToU8, zipSync, type Zippable } from 'fflate';
import {
  PDFDocument,
  PDFHexString,
  PDFName,
  PDFNull,
  PDFNumber,
  type PDFRef,
  StandardFonts,
} from 'pdf-lib';

const FIXED_DATE = new Date('2026-01-01T00:00:00Z');

export type EpubSection = {
  title: string;
  paragraphs: string[];
  // The section's epub:type, such as bodymatter or copyright-page.
  type?: string;
  // Sections sharing a file are cut at their anchors.
  file?: string;
};

export type EpubOptions = {
  title?: string;
  author?: string;
  cover?: { data: Uint8Array; mimeType: string };
  sections: EpubSection[];
  // EPUB 2 books carry an NCX instead of a nav document.
  version?: 2 | 3;
};

const escapeXml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// A small but well-formed EPUB, built the way real ones are laid out.
export function buildEpub({
  title,
  author,
  cover,
  sections,
  version = 3,
}: EpubOptions): Buffer {
  const files = new Map<string, EpubSection[]>();

  sections.forEach((section, index) => {
    const file = section.file ?? `section-${index}.xhtml`;
    files.set(file, [...(files.get(file) ?? []), section]);
  });

  const anchorOf = (section: EpubSection) => `s${sections.indexOf(section)}`;

  const fileOf = (section: EpubSection) =>
    [...files].find(([, list]) => list.includes(section))![0];

  const zip: Zippable = {
    mimetype: [strToU8('application/epub+zip'), { level: 0 }],
    'META-INF/container.xml': strToU8(
      `<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>`,
    ),
  };

  for (const [file, list] of files) {
    const body = list
      .map(
        (section) =>
          `<section id="${anchorOf(section)}"${section.type ? ` epub:type="${section.type}"` : ''}><h1>${escapeXml(section.title)}</h1>${section.paragraphs.map((p) => `<p>${escapeXml(p)}</p>`).join('')}</section>`,
      )
      .join('');

    zip[`OEBPS/${file}`] = strToU8(
      `<?xml version="1.0" encoding="utf-8"?><html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops"><head><title>x</title><script>window.evil = true</script></head><body>${body}</body></html>`,
    );
  }

  const href = (section: EpubSection) =>
    files.get(fileOf(section))!.length > 1
      ? `${fileOf(section)}#${anchorOf(section)}`
      : fileOf(section);

  const coverFile = cover
    ? `images/cover.${cover.mimeType === 'image/png' ? 'png' : 'jpg'}`
    : null;

  if (cover && coverFile) zip[`OEBPS/${coverFile}`] = cover.data;

  const manifest = [
    ...[...files.keys()].map(
      (file, index) =>
        `<item id="f${index}" href="${file}" media-type="application/xhtml+xml"/>`,
    ),
    version === 3
      ? '<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>'
      : '<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>',
    cover && coverFile
      ? `<item id="cover-img" href="${coverFile}" media-type="${cover.mimeType}"${version === 3 ? ' properties="cover-image"' : ''}/>`
      : '',
  ].join('');

  zip['OEBPS/content.opf'] = strToU8(
    `<?xml version="1.0"?><package xmlns="http://www.idpf.org/2007/opf" version="${version}.0"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/">${title ? `<dc:title>${escapeXml(title)}</dc:title>` : ''}${author ? `<dc:creator>${escapeXml(author)}</dc:creator>` : ''}${cover && version === 2 ? '<meta name="cover" content="cover-img"/>' : ''}</metadata><manifest>${manifest}</manifest><spine${version === 2 ? ' toc="ncx"' : ''}>${[...files.keys()].map((_, index) => `<itemref idref="f${index}"/>`).join('')}</spine></package>`,
  );

  if (version === 3) {
    zip['OEBPS/nav.xhtml'] = strToU8(
      `<?xml version="1.0"?><html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops"><body><nav epub:type="toc"><ol>${sections.map((section) => `<li><a href="${href(section)}">${escapeXml(section.title)}</a></li>`).join('')}</ol></nav></body></html>`,
    );
  } else {
    zip['OEBPS/toc.ncx'] = strToU8(
      `<?xml version="1.0"?><ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1"><navMap>${sections.map((section, index) => `<navPoint id="n${index}" playOrder="${index + 1}"><navLabel><text>${escapeXml(section.title)}</text></navLabel><content src="${href(section)}"/></navPoint>`).join('')}</navMap></ncx>`,
    );
  }

  // A fixed date keeps the same book byte-identical across builds.
  return Buffer.from(zipSync(zip, { mtime: FIXED_DATE }));
}

export type PdfBookmark = {
  title: string;
  // 1-based page.
  page: number;
  // Where on the page the entry starts, in PDF points from the bottom.
  y?: number;
  children?: PdfBookmark[];
};

export type PdfOptions = {
  title?: string;
  author?: string;
  // Each page's lines, top to bottom. An empty page list has no text at all.
  pages: string[][];
  bookmarks?: PdfBookmark[];
};

export const PDF_PAGE_HEIGHT = 792;
export const PDF_FIRST_LINE_Y = 740;
export const PDF_LINE_GAP = 20;

// The y a line is drawn at, for bookmarks that point into a page.
export const pdfLineY = (line: number) => PDF_FIRST_LINE_Y - line * PDF_LINE_GAP;

export async function buildPdf({
  title,
  author,
  pages,
  bookmarks = [],
}: PdfOptions): Promise<Buffer> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);

  doc.setCreationDate(FIXED_DATE);
  doc.setModificationDate(FIXED_DATE);
  if (title) doc.setTitle(title);
  if (author) doc.setAuthor(author);

  for (const lines of pages) {
    const page = doc.addPage([612, PDF_PAGE_HEIGHT]);

    lines.forEach((line, index) =>
      page.drawText(line, { x: 72, y: pdfLineY(index), size: 12, font }),
    );
  }

  if (bookmarks.length > 0) {
    const pageRefs = doc.getPages().map((page) => page.ref);
    const outlinesRef = doc.context.nextRef();
    const [first, last] = addOutlineItems(doc, bookmarks, outlinesRef, pageRefs);

    doc.context.assign(
      outlinesRef,
      doc.context.obj({
        Type: 'Outlines',
        First: first,
        Last: last,
        Count: bookmarks.length,
      }),
    );

    doc.catalog.set(PDFName.of('Outlines'), outlinesRef);
  }

  return Buffer.from(await doc.save());
}

function addOutlineItems(
  doc: PDFDocument,
  bookmarks: PdfBookmark[],
  parent: PDFRef,
  pageRefs: PDFRef[],
): [PDFRef, PDFRef] {
  const refs = bookmarks.map(() => doc.context.nextRef());

  bookmarks.forEach((bookmark, index) => {
    const ref = refs[index];

    const children = bookmark.children?.length
      ? addOutlineItems(doc, bookmark.children, ref, pageRefs)
      : null;

    const dest = doc.context.obj([
      pageRefs[bookmark.page - 1],
      PDFName.of('XYZ'),
      PDFNull,
      bookmark.y === undefined ? PDFNull : PDFNumber.of(bookmark.y),
      PDFNull,
    ]);

    const item = doc.context.obj({
      Title: PDFHexString.fromText(bookmark.title),
      Parent: parent,
      Dest: dest,
    });

    if (index > 0) item.set(PDFName.of('Prev'), refs[index - 1]);
    if (index < refs.length - 1) item.set(PDFName.of('Next'), refs[index + 1]);

    if (children) {
      item.set(PDFName.of('First'), children[0]);
      item.set(PDFName.of('Last'), children[1]);
      item.set(PDFName.of('Count'), PDFNumber.of(bookmark.children!.length));
    }

    doc.context.assign(ref, item);
  });

  return [refs[0], refs[refs.length - 1]];
}

// Words that read like a chapter, so word counts and openings are real.
export function prose(seed: string, sentences = 6): string[] {
  return Array.from(
    { length: sentences },
    (_, index) =>
      `${seed} sentence ${index + 1} walks along the quiet harbour road at dusk.`,
  );
}
