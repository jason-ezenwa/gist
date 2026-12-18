import { HttpException, HttpStatus } from '@nestjs/common';
import type { MonthlyChapterLimitError, RecapErrorCode } from '@gist/contracts';

export function recapError(
  code: RecapErrorCode,
  message: string,
): HttpException {
  return new HttpException(
    { statusCode: HttpStatus.CONFLICT, code, message },
    HttpStatus.CONFLICT,
  );
}

export function monthlyChapterLimitError(
  usage: Pick<MonthlyChapterLimitError, 'used' | 'limit' | 'resetsAt'>,
): HttpException {
  const body: MonthlyChapterLimitError = {
    code: 'monthly-chapter-limit',
    message: 'You have finished every chapter allowed this month',
    ...usage,
  };

  return new HttpException(
    { statusCode: HttpStatus.TOO_MANY_REQUESTS, ...body },
    HttpStatus.TOO_MANY_REQUESTS,
  );
}
