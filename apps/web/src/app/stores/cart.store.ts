import { HttpErrorResponse } from '@angular/common/http';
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
import { catchError, concatMap, EMPTY, finalize, Observable, tap } from 'rxjs';

import type { AddCartItemRequest, Cart } from '@shoply/shared-types';

import { CartApi } from '../data-access/cart.api';

/** What the cart page shows. */
export type CartState = 'loading' | 'ready' | 'empty' | 'error';

/** A change waiting to be sent, and what to do with its outcome. */
interface CartChange {
  sku: string;
  request: Observable<Cart>;
  resolve: () => void;
  reject: (error: unknown) => void;
}

/**
 * The visitor's cart, shared by the header, the product page and the cart page. The server works
 * out prices, stock and totals; this store only keeps its latest answer.
 *
 * Members starting with `_` are private to the store.
 */
export const CartStore = signalStore(
  { providedIn: 'root' },
  withState({
    /** SKUs with a change that has not been answered yet. */
    pendingSkus: [] as readonly string[],
  }),
  withProps(() => {
    const cartApi = inject(CartApi);
    return {
      _cartApi: cartApi,
      _cartResource: rxResource({ stream: () => cartApi.getCart() }),
    };
  }),
  withComputed(({ _cartResource }) => ({
    _cart: computed(() => (_cartResource.hasValue() ? _cartResource.value() : undefined)),
  })),
  withComputed(({ _cart, _cartResource }) => ({
    items: computed(() => _cart()?.items ?? []),
    /** Units that can be bought; 0 while loading. */
    totalQuantity: computed(() => _cart()?.totalQuantity ?? 0),
    subtotal: computed(() => _cart()?.subtotal ?? 0),
    cartState: computed((): CartState => {
      const cart = _cart();
      if (cart) {
        return cart.items.length > 0 ? 'ready' : 'empty';
      }
      // While reloading, the resource keeps the previous error, so isLoading must win over it.
      return _cartResource.isLoading() || !_cartResource.error() ? 'loading' : 'error';
    }),
  })),
  withMethods((store) => ({
    /** Asks for the cart again: prices and stock may have changed since. Keeps showing the old one. */
    reload(): void {
      store._cartResource.reload();
    },
  })),
  withMethods((store) => ({
    /**
     * Sends the changes one after the other, in the order they were made (concatMap). Sent
     * together, an older answer could arrive last and replace a newer cart; and before the first
     * answer has brought the cookie, the server would create a cart for each of them.
     */
    _send: rxMethod<CartChange>(
      concatMap(({ sku, request, resolve, reject }) =>
        request.pipe(
          tap((cart) => {
            // Also drops a load that is still on its way, whose answer would be older than this.
            store._cartResource.set(cart);
            resolve();
          }),
          catchError((error: unknown) => {
            // The cart on the screen was out of date: an item is gone, or there is less in stock.
            if (error instanceof HttpErrorResponse && [404, 409].includes(error.status)) {
              store.reload();
            }
            reject(error);
            return EMPTY;
          }),
          finalize(() =>
            patchState(store, ({ pendingSkus }) => ({ pendingSkus: withoutOne(pendingSkus, sku) })),
          ),
        ),
      ),
    ),
  })),
  withMethods((store) => {
    function change(sku: string, request: Observable<Cart>): Promise<void> {
      patchState(store, ({ pendingSkus }) => ({ pendingSkus: [...pendingSkus, sku] }));
      return new Promise((resolve, reject) => store._send({ sku, request, resolve, reject }));
    }

    // Each promise settles when the server has answered, and rejects with its error, so that the
    // component can tell the user.
    return {
      addItem: (request: AddCartItemRequest): Promise<void> =>
        change(request.sku, store._cartApi.addItem(request)),
      updateQuantity: (sku: string, quantity: number): Promise<void> =>
        change(sku, store._cartApi.updateQuantity(sku, quantity)),
      removeItem: (sku: string): Promise<void> => change(sku, store._cartApi.removeItem(sku)),
      /** Whether a change of this item is still on its way. Reads a signal, so templates follow it. */
      isPending: (sku: string): boolean => store.pendingSkus().includes(sku),
    };
  }),
);

/** The list without the first entry of this SKU: another change of it may still be waiting. */
function withoutOne(skus: readonly string[], sku: string): string[] {
  const index = skus.indexOf(sku);
  return skus.filter((_, position) => position !== index);
}
