import { computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import {
  patchState,
  signalStore,
  withComputed,
  withMethods,
  withProps,
  withState,
} from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { tap } from 'rxjs';

import type { SortOption } from '@shoply/shared-types';

import { ProductsApi } from '../../data-access/products.api';

/** Three rows of four on large screens, six rows of two on small ones. */
export const PAGE_SIZE = 12;

/** What a list page asks for, read from its URL. */
export interface ProductListQuery {
  categoryId?: string;
  q?: string;
  sort: SortOption;
  /** Starts at 1. */
  page: number;
}

/** What the list shows. `outOfRange`: products match, but not on a page this far. */
export type ProductListState = 'loading' | 'ready' | 'empty' | 'outOfRange' | 'error';

/**
 * One page of products. Provided by the category and the search page, so each has its own.
 * The URL is the source of the query: the page passes it in, and changing the sort or the page
 * means navigating, never calling a method here.
 */
export const ProductListStore = signalStore(
  withState({ query: null as ProductListQuery | null }),
  withProps((store) => {
    // Injected here, in the injection context; never inside the resource stream.
    const productsApi = inject(ProductsApi);

    return {
      _pageResource: rxResource({
        // undefined keeps the resource idle until there is something to ask for.
        params: () => store.query() ?? undefined,
        stream: ({ params }) => productsApi.getProducts({ ...params, pageSize: PAGE_SIZE }),
      }),
    };
  }),
  withComputed(({ _pageResource }) => ({
    _result: computed(() => (_pageResource.hasValue() ? _pageResource.value() : undefined)),
  })),
  withComputed(({ _result, _pageResource, query }) => ({
    products: computed(() => _result()?.items ?? []),
    /** How many products match in total; undefined until the first answer to this query. */
    total: computed(() => _result()?.total),
    /** At least 1, like the page number. */
    pageCount: computed(() => Math.max(1, Math.ceil((_result()?.total ?? 0) / PAGE_SIZE))),
    page: computed(() => query()?.page ?? 1),
    sort: computed((): SortOption => query()?.sort ?? 'relevance'),
    listState: computed((): ProductListState => {
      const result = _result();
      if (result) {
        if (result.items.length > 0) {
          return 'ready';
        }
        return result.total === 0 ? 'empty' : 'outOfRange';
      }
      // While reloading, the resource keeps the previous error, so isLoading must win over it.
      return _pageResource.isLoading() || !_pageResource.error() ? 'loading' : 'error';
    }),
  })),
  withMethods((store) => ({
    /**
     * Pass a signal: rxMethod keeps tracking it, so a new URL loads the new page. null asks for
     * nothing, e.g. a search without a keyword.
     */
    connectQuery: rxMethod<ProductListQuery | null>(tap((query) => patchState(store, { query }))),

    /** Loads the same page again, e.g. after a load error. */
    reload(): void {
      store._pageResource.reload();
    },
  })),
);
