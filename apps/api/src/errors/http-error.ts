/**
 * An error made by Express and its middleware (the http-errors library), e.g. when the body is too
 * large. It is not a NestJS HttpException.
 */
export interface HttpError extends Error {
  statusCode: number;
  /** Whether the message may be shown to the client. */
  expose: boolean;
}

export function isHttpError(error: unknown): error is HttpError {
  return (
    error instanceof Error &&
    'statusCode' in error &&
    typeof error.statusCode === 'number' &&
    'expose' in error &&
    typeof error.expose === 'boolean'
  );
}
