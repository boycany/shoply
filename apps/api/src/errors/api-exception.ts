import { HttpException, type HttpStatus } from '@nestjs/common';

import type { ErrorCode, ErrorResponse } from '@shoply/shared-types';

/**
 * An error the frontend reacts to: it carries a code that stays the same when the message is
 * reworded. The body is an ErrorResponse without `requestId`, which comes with the exception
 * filter in stage 5. See ADR 0008.
 */
export class ApiException extends HttpException {
  constructor(
    statusCode: HttpStatus,
    code: ErrorCode,
    message: string,
    details?: ErrorResponse['details'],
  ) {
    const body: Omit<ErrorResponse, 'requestId'> = { statusCode, code, message, details };
    super(body, statusCode);
  }
}
