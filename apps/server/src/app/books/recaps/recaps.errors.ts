import { HttpException, HttpStatus } from '@nestjs/common';
import type { RecapErrorCode } from '@gist/contracts';

export function recapError(
  code: RecapErrorCode,
  message: string,
): HttpException {
  return new HttpException(
    { statusCode: HttpStatus.CONFLICT, code, message },
    HttpStatus.CONFLICT,
  );
}
