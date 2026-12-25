import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { catchError, EMPTY, exhaustMap, pipe, tap } from 'rxjs';

import type { Product } from '@shoply/shared-types';

import { ProductsApi } from '../data-access/products.api';

export const RECOMMENDATIONS_PAGE_SIZE = 12;

/** The first page and two more load by themselves while scrolling; then the user has to ask. */
export const AUTO_LOADED_PAGES = 3;

/**
 * The product wall at the bottom of the home page: the best-selling products, page after page.
 * For the whole app, so the products are still there when the user comes back from one of them,
 * and the back button can return to where they were.
 */
export const RecommendationsStore = signalStore(
  { providedIn: 'root' },
  withState({
    products: [] as readonly Product[],
    /** How many pages have been loaded. */
    page: 0,
    /** undefined until the first page has arrived. */
    total: undefined as number | undefined,
    isLoading: false,
    hasError: false,
  }),
  withComputed(({ page, total }) => ({
    hasMore: computed(() => {
      const count = total();
      return count === undefined || page() * RECOMMENDATIONS_PAGE_SIZE < count;
    }),
  })),
  withComputed(({ hasMore, isLoading, hasError, page }) => ({
    /** Not after an error: it would try again and again while the user is not doing anything. */
    loadsByItself: computed(
      () => hasMore() && !isLoading() && !hasError() && page() < AUTO_LOADED_PAGES,
    ),
    /** From here on nothing more loads unless the user asks for it. */
    waitsForUser: computed(() => hasMore() && (hasError() || page() >= AUTO_LOADED_PAGES)),
  })),
  withMethods((store, productsApi = inject(ProductsApi)) => ({
    /** Also tries again after an error. Ignored while a page is on its way (exhaustMap). */
    loadMore: rxMethod<void>(
      pipe(
        exhaustMap(() => {
          if (!store.hasMore()) {
            return EMPTY;
          }
          const page = store.page() + 1;
          patchState(store, { isLoading: true, hasError: false });

          return productsApi.getProducts({ page, pageSize: RECOMMENDATIONS_PAGE_SIZE }).pipe(
            tap(({ items, total }) =>
              patchState(store, ({ products }) => ({
                products: appendNew(products, items),
                page,
                total,
                isLoading: false,
              })),
            ),
            catchError(() => {
              patchState(store, { isLoading: false, hasError: true });
              return EMPTY;
            }),
          );
        }),
      ),
    ),
  })),
);

/**
 * The order follows the sales, which change between two pages: a product may move from the
 * second page to the first, or the other way round, and come a second time.
 */
function appendNew(products: readonly Product[], items: Product[]): Product[] {
  const known = new Set(products.map(({ id }) => id));
  return [...products, ...items.filter(({ id }) => !known.has(id))];
}
