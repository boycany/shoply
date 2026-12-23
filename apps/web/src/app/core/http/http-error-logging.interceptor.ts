import { HttpErrorResponse, type HttpInterceptorFn } from '@angular/common/http';
import { tap } from 'rxjs';

/**
 * Development aid, registered only in dev mode (see app.config.ts). The browser already logs
 * failed requests; this adds what it does not show: the server's error body, and a plain
 * explanation when the server could not be reached at all.
 *
 * It only looks at the error and passes it on unchanged, so callers still handle it.
 */
export const httpErrorLoggingInterceptor: HttpInterceptorFn = (request, next) =>
  next(request).pipe(
    tap({
      error: (error: unknown) => {
        if (error instanceof HttpErrorResponse) {
          logHttpError(`[HTTP] ${request.method} ${request.urlWithParams} failed:`, error);
        }
      },
    }),
  );

/**
 * In development every request goes through the dev server's proxy (ADR 0011). When the API is
 * stopped or too slow, the proxy answers instead of the API, so say what that most likely means.
 * 503 is left out: that is usually the server itself saying it is busy.
 */
const PROXY_HINTS: Partial<Record<number, string>> = {
  502: ' (the proxy could not reach the API; is the API running?)',
  504: ' (the proxy timed out waiting for the API; is the API running?)',
};

/**
 * 4xx is often expected (e.g. a mistyped product URL), so it is a warning; the rest are errors.
 * Only the status code is logged: statusText is deprecated, as over HTTP/2 and later it stays
 * 'OK' whatever the status.
 */
function logHttpError(prefix: string, error: HttpErrorResponse): void {
  if (error.status === 0) {
    console.error(`${prefix} could not reach the server (status 0)`, error.error);
  } else if (error.status < 500) {
    console.warn(`${prefix} ${error.status}`, error.error);
  } else {
    console.error(`${prefix} ${error.status}${PROXY_HINTS[error.status] ?? ''}`, error.error);
  }
}
