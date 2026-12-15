import { HttpException, HttpStatus, NotFoundException } from '@nestjs/common';
import type { BookErrorCode } from '@gist/contracts';

export function bookError(
  status: HttpStatus,
  code: BookErrorCode,
  message: string,
  extra: Record<string, string> = {},
): HttpException {
  return new HttpException({ statusCode: status, code, message, ...extra }, status);
}

export function bookUnreadable(): HttpException {
  return bookError(
    HttpStatus.UNPROCESSABLE_ENTITY,
    'book-unreadable',
    "We couldn't read this book",
  );
}

export function bookProcessingFailed(): HttpException {
  return bookError(
    HttpStatus.BAD_GATEWAY,
    'book-processing-failed',
    'Something went wrong, try again',
  );
}

export function alreadyOnShelf(bookId: string): HttpException {
  return bookError(
    HttpStatus.CONFLICT,
    'already-on-shelf',
    'This book is already on your shelf',
    { bookId },
  );
}

export function bookNotFound(): NotFoundException {
  return new NotFoundException('Book not found');
}

export function chapterNotFound(): NotFoundException {
  return new NotFoundException('Chapter not found');
}

// The file is the problem. Caught where the book is read and turned into a 422.
export class BookUnreadableError extends Error {
  constructor(readonly reason: string) {
    super(reason);
    this.name = 'BookUnreadableError';
  }
}
