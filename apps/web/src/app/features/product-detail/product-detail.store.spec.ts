import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import type { Product } from '@shoply/shared-types';

import { ProductDetailStore } from './product-detail.store';

function product(id: string): Product {
  return {
    id,
    name: `name-${id}`,
    brand: 'Brand',
    promoText: null,
    description: 'Description',
    images: [],
    categoryId: 'c-a',
    price: 100,
    originalPrice: null,
    tags: [],
    variants: [{ sku: `${id}-1`, options: { color: '黑色' }, stock: 1 }],
    rating: 4,
    reviewCount: 1,
    soldCount: 1,
    createdAt: '2026-01-01T00:00:00.000Z',
  };
}

describe('ProductDetailStore', () => {
  let store: InstanceType<typeof ProductDetailStore>;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      // In the app ProductDetailPage provides this store; here the test injector does.
      providers: [ProductDetailStore, provideHttpClient(), provideHttpClientTesting()],
    });
    store = TestBed.inject(ProductDetailStore);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  /** The resource hands its result over through a Promise; wait until it has settled. */
  async function settle(): Promise<void> {
    await TestBed.inject(ApplicationRef).whenStable();
  }

  it('loads the product for the connected ID', async () => {
    store.connectProductId('p001');
    TestBed.tick();

    httpTesting.expectOne('/api/products/p001').flush(product('p001'));
    await settle();

    expect(store.isLoading()).toBe(false);
    expect(store.product()?.id).toBe('p001');
  });

  it('loads the new product when the ID signal changes', async () => {
    const id = signal('p001');
    store.connectProductId(id);
    TestBed.tick();
    httpTesting.expectOne('/api/products/p001').flush(product('p001'));
    await settle();

    id.set('p002');
    TestBed.tick();
    httpTesting.expectOne('/api/products/p002').flush(product('p002'));
    await settle();

    expect(store.product()?.id).toBe('p002');
  });

  it('has no product instead of throwing when the request fails', async () => {
    store.connectProductId('missing');
    TestBed.tick();

    httpTesting
      .expectOne('/api/products/missing')
      .flush(null, { status: 404, statusText: 'Not Found' });
    await settle();

    expect(store.error()).toBeDefined();
    expect(() => store.product()).not.toThrow();
    expect(store.product()).toBeUndefined();
  });
});
