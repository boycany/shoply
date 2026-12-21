import { computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import {
  patchState,
  signalStore,
  withComputed,
  withLinkedState,
  withMethods,
  withProps,
  withState,
} from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { tap } from 'rxjs';

import { ProductsApi } from '../../data-access/products.api';
import {
  buildOptionGroups,
  findVariant,
  initialSelection,
  selectOption as nextSelection,
} from './variant-selection';

/**
 * State of the product detail page. Provided by ProductDetailPage, so a new page gets a
 * fresh store. The quantity is added in a later step.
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
  // Recomputed whenever the product changes, so another product starts from its own default.
  withLinkedState(({ product }) => ({
    selectedOptions: () => initialSelection(product()?.variants ?? []),
  })),
  withComputed(({ product, selectedOptions }) => ({
    /** Rows for the variant selector. */
    optionGroups: computed(() => buildOptionGroups(product()?.variants ?? [], selectedOptions())),
    /** The chosen variant; undefined until every group has a selection. */
    selectedVariant: computed(() => {
      const current = product();
      return current ? findVariant(current.variants, selectedOptions()) : undefined;
    }),
    /** True when no variant of the product has stock. */
    isSoldOut: computed(() => {
      const current = product();
      return !!current && current.variants.every((variant) => variant.stock === 0);
    }),
  })),
  withComputed(({ product, selectedVariant }) => ({
    /** The chosen variant's own price if it has one, otherwise the product price. */
    price: computed(() => selectedVariant()?.price ?? product()?.price),
    /** The chosen variant can be selected and viewed, but has no stock. */
    isSelectedSoldOut: computed(() => selectedVariant()?.stock === 0),
  })),
  withComputed(({ product, price }) => ({
    /**
     * How much cheaper the current price is than the original price; undefined when there is
     * no original price or it is not higher (e.g. a variant priced above it).
     */
    savings: computed(() => {
      const originalPrice = product()?.originalPrice;
      const current = price();
      return originalPrice != null && current !== undefined && originalPrice > current
        ? originalPrice - current
        : undefined;
    }),
  })),
  withMethods((store) => ({
    /**
     * Pass the page's `id` input signal itself: rxMethod keeps tracking it, so navigating
     * from one product to another (which reuses the page component) loads the new one.
     */
    connectProductId: rxMethod<string>(tap((productId) => patchState(store, { productId }))),

    /**
     * Sold-out values can be selected, so users can see they are sold out. A value that is not
     * offered with the current selection is ignored; the store guards its own rules.
     */
    selectOption(key: string, value: string): void {
      const current = store.product();
      const choice = store
        .optionGroups()
        .find((group) => group.key === key)
        ?.choices.find((candidate) => candidate.value === value);
      if (!current || !choice) {
        return;
      }

      patchState(store, {
        selectedOptions: nextSelection(current.variants, store.selectedOptions(), key, value),
      });
    },
  })),
);
