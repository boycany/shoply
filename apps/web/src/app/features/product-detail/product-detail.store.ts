import { HttpErrorResponse } from '@angular/common/http';
import { computed, inject, linkedSignal } from '@angular/core';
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

/** Most units of one variant a customer can choose at once. */
export const MAX_QUANTITY = 20;

/** At or below this stock (but not sold out), the page shows a "僅剩 N 件" hint. */
export const LOW_STOCK_THRESHOLD = 5;

/** What the page shows. Only one of them at a time. */
export type ProductPageState = 'loading' | 'ready' | 'notFound' | 'error';

/** Keeps a quantity between 1 and the maximum (1 when nothing can be bought). */
function clampQuantity(quantity: number, max: number): number {
  return Math.min(Math.max(1, Math.round(quantity)), Math.max(1, max));
}

/**
 * State of the product detail page. Provided by ProductDetailPage, so a new page gets a
 * fresh store.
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
  withComputed(({ product, isLoading, error }) => ({
    /**
     * The checks run in this order on purpose. While reloading, the resource keeps the previous
     * result, an error included, so isLoading must win over error for a retry to show 'loading'.
     * HttpErrorResponse has a name and a message, so the resource keeps it as it is instead of
     * wrapping it.
     */
    pageState: computed((): ProductPageState => {
      if (product()) {
        return 'ready';
      }
      const loadError = error();
      // Also covers the moment before an ID arrives, when the resource is idle.
      if (isLoading() || !loadError) {
        return 'loading';
      }
      return loadError instanceof HttpErrorResponse && loadError.status === 404
        ? 'notFound'
        : 'error';
    }),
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
    /** MAX_QUANTITY, or the stock when there is less. */
    maxQuantity: computed(() => Math.min(MAX_QUANTITY, selectedVariant()?.stock ?? 0)),
    /** The stock when it is low (1 to LOW_STOCK_THRESHOLD), otherwise undefined. */
    lowStock: computed(() => {
      const stock = selectedVariant()?.stock;
      return stock !== undefined && stock > 0 && stock <= LOW_STOCK_THRESHOLD ? stock : undefined;
    }),
  })),
  withLinkedState(({ product, maxQuantity }) => ({
    /**
     * Back to 1 for another product. Within a product it survives a change of variant, lowered
     * to the new maximum when it is above it.
     */
    quantity: linkedSignal<{ productId: string | undefined; max: number }, number>({
      source: () => ({ productId: product()?.id, max: maxQuantity() }),
      computation: (source, previous) =>
        previous && previous.source.productId === source.productId
          ? clampQuantity(previous.value, source.max)
          : 1,
    }),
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
    /** Loads the current product again, e.g. after a load error. */
    reload(): void {
      store._productResource.reload();
    },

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

    /** Kept between 1 and maxQuantity, whatever the caller passes. */
    setQuantity(quantity: number): void {
      patchState(store, { quantity: clampQuantity(quantity, store.maxQuantity()) });
    },
  })),
);
