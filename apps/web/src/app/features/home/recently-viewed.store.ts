import { computed, effect, inject, untracked } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { signalStore, withComputed, withHooks, withProps } from '@ngrx/signals';

import { ProductsApi } from '../../data-access/products.api';
import { RecentlyViewedStore } from '../../stores/recently-viewed.store';

/** One row on large screens. */
export const RECENTLY_VIEWED_SHOWN = 4;

/**
 * The viewed products as they are now: only their IDs are kept in the browser. Provided by the
 * section on the home page, so they are looked up when it is shown, not on every product page.
 */
export const RecentlyViewedProductsStore = signalStore(
  withProps(() => {
    const productsApi = inject(ProductsApi);
    const recentlyViewed = inject(RecentlyViewedStore);
    const { ids } = recentlyViewed;
    return {
      _recentlyViewed: recentlyViewed,
      /**
       * Room is kept for as many as last time. The back button restores the scroll position
       * before the products are here, so until then the page must be as high as it was. What is
       * new appears afterwards, and the browser keeps the visible part in place (scroll anchoring).
       */
      _expected: untracked(() =>
        Math.min(recentlyViewed.shownOnHome() ?? ids().length, ids().length),
      ),
      _productsResource: rxResource({
        // undefined asks for nothing: there may be no viewed products.
        params: () => (ids().length > 0 ? ids() : undefined),
        stream: ({ params }) => productsApi.getProductsByIds(params),
      }),
    };
  }),
  withComputed(({ _expected, _productsResource }) => ({
    products: computed(() =>
      _productsResource.hasValue() ? _productsResource.value().slice(0, RECENTLY_VIEWED_SHOWN) : [],
    ),
    /** How many cards to keep room for; 0 when there is nothing to wait for, or it failed. */
    pendingCount: computed(() =>
      _productsResource.hasValue() || _productsResource.error()
        ? 0
        : Math.min(_expected, RECENTLY_VIEWED_SHOWN),
    ),
  })),
  withHooks({
    onInit(store): void {
      effect(() => {
        const isSettled = !store._productsResource.isLoading();
        const count = store.products().length;
        if (isSettled) {
          untracked(() => store._recentlyViewed.rememberShown(count));
        }
      });
    },
  }),
);
