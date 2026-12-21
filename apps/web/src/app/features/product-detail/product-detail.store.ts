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

import { ProductsApi } from '../../data-access/products.api';

/**
 * State of the product detail page. Provided by ProductDetailPage, so a new page gets a
 * fresh store. Later steps add the variant selection and quantity here.
 */
export const ProductDetailStore = signalStore(
  withState({ productId: null as string | null }),
  withProps((store) => {
    // Injected here, in the injection context; never inside the resource stream.
    const productsApi = inject(ProductsApi);

    return {
      _productResource: rxResource({
        // undefined keeps the resource idle until a product ID arrives.
        params: () => store.productId() ?? undefined,
        stream: ({ params }) => productsApi.getProduct(params),
      }),
    };
  }),
  withComputed(({ _productResource }) => ({
    /** The loaded product; undefined while loading or after an error. */
    product: computed(() => (_productResource.hasValue() ? _productResource.value() : undefined)),
    isLoading: _productResource.isLoading,
    error: _productResource.error,
  })),
  withMethods((store) => ({
    /**
     * Pass the page's `id` input signal itself: rxMethod keeps tracking it, so navigating
     * from one product to another (which reuses the page component) loads the new one.
     */
    connectProductId: rxMethod<string>(tap((productId) => patchState(store, { productId }))),
  })),
);
