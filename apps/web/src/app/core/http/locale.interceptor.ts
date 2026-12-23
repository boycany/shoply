import type { HttpInterceptorFn } from '@angular/common/http';
import { inject, LOCALE_ID } from '@angular/core';

import { API_BASE } from '../../data-access/api-base';

/**
 * Asks the API for text in the language of this build, e.g. `/api/products/p001?locale=en`.
 * LOCALE_ID is set by the build and uses the same codes as the API ("zh-Hant" and "en").
 */
export const localeInterceptor: HttpInterceptorFn = (request, next) =>
  request.url.startsWith(`${API_BASE}/`)
    ? next(request.clone({ setParams: { locale: inject(LOCALE_ID) } }))
    : next(request);
