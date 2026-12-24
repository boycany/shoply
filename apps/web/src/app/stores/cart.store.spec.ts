import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import type { Cart } from '@shoply/shared-types';

import { CartStore } from './cart.store';

const EMPTY: Cart = { items: [], totalQuantity: 0, subtotal: 0 };

/** Only the numbers matter here; the store does not look into the items. */
function cartOf(totalQuantity: number): Cart {
  return {
    items: [{ productId: 'p1', sku: 'a', quantity: totalQuantity, availability: 'discontinued' }],
    totalQuantity,
    subtotal: totalQuantity * 100,
  };
}

const ADD = { productId: 'p1', sku: 'a', quantity: 1 };
const POST = { method: 'POST', url: '/api/cart/items' };

describe('CartStore', () => {
  let httpTesting: HttpTestingController;
  let store: InstanceType<typeof CartStore>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    httpTesting = TestBed.inject(HttpTestingController);
    store = TestBed.inject(CartStore);
    TestBed.tick();
  });

  afterEach(() => httpTesting.verify());

  async function answerLoad(cart: Cart): Promise<void> {
    httpTesting.expectOne('/api/cart').flush(cart);
    await TestBed.inject(ApplicationRef).whenStable();
  }

  it('loads the cart, and tells an empty one from one with items', async () => {
    expect(store.cartState()).toBe('loading');
    expect(store.totalQuantity()).toBe(0);

    await answerLoad(EMPTY);
    expect(store.cartState()).toBe('empty');

    store.reload();
    TestBed.tick();
    await answerLoad(cartOf(2));
    expect(store.cartState()).toBe('ready');
    expect(store.totalQuantity()).toBe(2);
    expect(store.subtotal()).toBe(200);
  });

  it('shows an error when the cart cannot be loaded, and loading again on a retry', async () => {
    httpTesting.expectOne('/api/cart').flush(null, { status: 500, statusText: 'Error' });
    await TestBed.inject(ApplicationRef).whenStable();
    expect(store.cartState()).toBe('error');

    store.reload();
    TestBed.tick();
    expect(store.cartState()).toBe('loading');
    await answerLoad(EMPTY);
  });

  it('replaces the cart with the answer to a change', async () => {
    await answerLoad(EMPTY);

    const added = store.addItem(ADD);
    expect(store.isPending('a')).toBe(true);
    httpTesting.expectOne(POST).flush(cartOf(1));
    await added;

    expect(store.totalQuantity()).toBe(1);
    expect(store.isPending('a')).toBe(false);
  });

  it('sends the next change only after the one before it was answered', async () => {
    await answerLoad(EMPTY);

    const first = store.addItem(ADD);
    const second = store.addItem(ADD);
    // expectOne also fails when there are two.
    const request = httpTesting.expectOne(POST);
    request.flush(cartOf(1));
    await first;
    expect(store.isPending('a')).toBe(true);

    httpTesting.expectOne(POST).flush(cartOf(2));
    await second;
    expect(store.totalQuantity()).toBe(2);
    expect(store.isPending('a')).toBe(false);
  });

  it('ignores the first load when a change is answered before it', async () => {
    const load = httpTesting.expectOne('/api/cart');

    const added = store.addItem(ADD);
    httpTesting.expectOne(POST).flush(cartOf(1));
    await added;

    expect(load.cancelled).toBe(true);
    expect(store.totalQuantity()).toBe(1);
  });

  it('passes a failure on, and goes on with the next change', async () => {
    await answerLoad(cartOf(1));

    const failed = store.updateQuantity('a', 5);
    const next = store.removeItem('a');
    httpTesting
      .expectOne({ method: 'PATCH', url: '/api/cart/items/a' })
      .flush(null, { status: 500, statusText: 'Error' });
    await expect(failed).rejects.toMatchObject({ status: 500 });

    httpTesting.expectOne({ method: 'DELETE', url: '/api/cart/items/a' }).flush(EMPTY);
    await next;
    expect(store.cartState()).toBe('empty');
  });

  it.each([404, 409])('loads the cart again after a %i: it was out of date', async (status) => {
    await answerLoad(cartOf(4));

    const failed = store.updateQuantity('a', 5);
    httpTesting
      .expectOne({ method: 'PATCH', url: '/api/cart/items/a' })
      .flush(null, { status, statusText: 'Error' });
    await expect(failed).rejects.toMatchObject({ status });

    TestBed.tick();
    // The old cart stays on the screen until the new one arrives.
    expect(store.totalQuantity()).toBe(4);
    await answerLoad(cartOf(2));
    expect(store.totalQuantity()).toBe(2);
  });
});
