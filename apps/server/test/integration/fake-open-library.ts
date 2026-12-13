import { http, HttpResponse } from 'msw';
import {
  OPEN_LIBRARY_COVERS_URL,
  OPEN_LIBRARY_SEARCH_URL,
} from '../../src/app/books/books.constants';

// Open Library's search and covers. By default it knows no book.
export class FakeOpenLibrary {
  readonly searches: URLSearchParams[] = [];
  private cover: Buffer | null = null;
  private failing = false;

  readonly handlers = [
    http.get(OPEN_LIBRARY_SEARCH_URL, ({ request }) => {
      this.searches.push(new URL(request.url).searchParams);
      if (this.failing) return new HttpResponse(null, { status: 503 });

      return HttpResponse.json({
        docs: this.cover ? [{ cover_i: 12345 }] : [],
      });
    }),
    http.get(`${OPEN_LIBRARY_COVERS_URL}/:file`, () =>
      this.cover
        ? new HttpResponse(this.cover, { headers: { 'content-type': 'image/jpeg' } })
        : new HttpResponse(null, { status: 404 }),
    ),
  ];

  hasCover(data: Buffer): void {
    this.cover = data;
  }

  fail(): void {
    this.failing = true;
  }

  reset(): void {
    this.searches.length = 0;
    this.cover = null;
    this.failing = false;
  }
}

export const fakeOpenLibrary = new FakeOpenLibrary();
