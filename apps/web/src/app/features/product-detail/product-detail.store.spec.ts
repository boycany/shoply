import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef, signal, type Signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { MAX_QUANTITY_PER_ADD, type Product, type Variant } from '@shoply/shared-types';

import { LOW_STOCK_THRESHOLD, ProductDetailStore } from './product-detail.store';

/** Same shape as seed product p001: white only comes in 128GB, and that one is sold out. */
const PHONE_VARIANTS: Variant[] = [
  { sku: 'blk-128', options: { color: '曜石黑', capacity: '128GB' }, stock: 12 },
  { sku: 'blk-256', options: { color: '曜石黑', capacity: '256GB' }, price: 27900, stock: 5 },
  { sku: 'wht-128', options: { color: '珍珠白', capacity: '128GB' }, stock: 0 },
];

function product(id: string, variants: Variant[] = PHONE_VARIANTS): Product {
  return {
    id,
    name: `name-${id}`,
    brand: 'Brand',
    promoText: null,
    description: 'Description',
    highlights: [],
    images: [],
    categoryId: 'c-a',
    price: 24900,
    originalPrice: null,
    tags: [],
    variants,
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

  /**
   * Connects an ID the way the page does. Given a signal, rxMethod sets up an effect that must
   * belong to an injection context (the page calls it in its constructor), so do the same here.
   */
  function connect(productId: string | Signal<string>): void {
    TestBed.runInInjectionContext(() => store.connectProductId(productId));
  }

  /** The resource hands its result over through a Promise; wait until it has settled. */
  async function settle(): Promise<void> {
    await TestBed.inject(ApplicationRef).whenStable();
  }

  it('loads the product for the connected ID', async () => {
    connect('p001');
    TestBed.tick();

    httpTesting.expectOne('/api/products/p001').flush(product('p001'));
    await settle();

    expect(store.isLoading()).toBe(false);
    expect(store.product()?.id).toBe('p001');
  });

  it('loads the new product when the ID signal changes', async () => {
    const id = signal('p001');
    connect(id);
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
    connect('missing');
    TestBed.tick();

    httpTesting
      .expectOne('/api/products/missing')
      .flush(null, { status: 404, statusText: 'Not Found' });
    await settle();

    expect(store.error()).toBeDefined();
    expect(() => store.product()).not.toThrow();
    expect(store.product()).toBeUndefined();
  });

  describe('page state', () => {
    it('is loading until the product arrives, then ready', async () => {
      connect('p001');
      TestBed.tick();
      expect(store.pageState()).toBe('loading');

      httpTesting.expectOne('/api/products/p001').flush(product('p001'));
      await settle();

      expect(store.pageState()).toBe('ready');
    });

    it('is notFound when the API answers 404', async () => {
      connect('missing');
      TestBed.tick();

      httpTesting
        .expectOne('/api/products/missing')
        .flush(null, { status: 404, statusText: 'Not Found' });
      await settle();

      expect(store.pageState()).toBe('notFound');
    });

    it('is error for any other failure', async () => {
      connect('p001');
      TestBed.tick();

      httpTesting
        .expectOne('/api/products/p001')
        .flush(null, { status: 500, statusText: 'Internal Server Error' });
      await settle();

      expect(store.pageState()).toBe('error');
    });

    it('loads again on reload, showing loading until it succeeds', async () => {
      connect('p001');
      TestBed.tick();
      httpTesting
        .expectOne('/api/products/p001')
        .flush(null, { status: 500, statusText: 'Internal Server Error' });
      await settle();

      store.reload();
      TestBed.tick();
      expect(store.pageState()).toBe('loading');

      httpTesting.expectOne('/api/products/p001').flush(product('p001'));
      await settle();

      expect(store.pageState()).toBe('ready');
      expect(store.product()?.id).toBe('p001');
    });
  });

  describe('variant selection', () => {
    /** Connects an ID, answers its request and waits for the store to settle. */
    async function load(body: Product): Promise<void> {
      connect(body.id);
      TestBed.tick();
      httpTesting.expectOne(`/api/products/${body.id}`).flush(body);
      await settle();
    }

    it('preselects the first variant in stock once the product loads', async () => {
      await load(product('p001'));

      expect(store.selectedOptions()).toEqual({ color: '曜石黑', capacity: '128GB' });
      expect(store.selectedVariant()?.sku).toBe('blk-128');
      expect(store.price()).toBe(24900);
    });

    it('builds the selector rows from the current selection', async () => {
      await load(product('p001'));

      expect(
        store.optionGroups().map((group) => group.choices.map((choice) => choice.status)),
      ).toEqual([
        ['available', 'soldOut'],
        ['available', 'available'],
      ]);
    });

    it("uses the selected variant's own price", async () => {
      await load(product('p001'));

      store.selectOption('capacity', '256GB');

      expect(store.selectedVariant()?.sku).toBe('blk-256');
      expect(store.price()).toBe(27900);
    });

    it('works out the savings against the original price', async () => {
      await load({ ...product('p001'), originalPrice: 26900 });

      expect(store.savings()).toBe(2000);
    });

    it('has no savings when the selected variant costs more than the original price', async () => {
      await load({ ...product('p001'), originalPrice: 26900 });

      store.selectOption('capacity', '256GB');

      expect(store.price()).toBe(27900);
      expect(store.savings()).toBeUndefined();
    });

    it('allows a sold-out value and reports the selection as sold out', async () => {
      await load(product('p001'));
      expect(store.isSelectedSoldOut()).toBe(false);

      store.selectOption('color', '珍珠白');

      expect(store.selectedOptions()).toEqual({ color: '珍珠白', capacity: '128GB' });
      expect(store.isSelectedSoldOut()).toBe(true);
    });

    it('caps the quantity at MAX_QUANTITY_PER_ADD when there is plenty of stock', async () => {
      await load(product('p002', [{ sku: 'many', options: { color: '銀' }, stock: 30 }]));

      expect(store.maxQuantity()).toBe(MAX_QUANTITY_PER_ADD);
      expect(store.lowStock()).toBeUndefined();
    });

    it('limits the quantity to the stock, without a hint while stock is not low', async () => {
      await load(product('p001'));

      // 128GB black has 12 in stock.
      expect(store.maxQuantity()).toBe(12);
      expect(store.lowStock()).toBeUndefined();
    });

    it('reports a stock at or below LOW_STOCK_THRESHOLD', async () => {
      await load(product('p001'));

      store.selectOption('capacity', '256GB');

      expect(store.maxQuantity()).toBe(5);
      expect(store.lowStock()).toBe(LOW_STOCK_THRESHOLD);
    });

    it('keeps the quantity across variants, lowered to the new maximum', async () => {
      await load(product('p001'));
      store.setQuantity(8);

      store.selectOption('capacity', '256GB');

      expect(store.quantity()).toBe(5);
    });

    it('keeps a set quantity between 1 and the maximum', async () => {
      await load(product('p001'));

      store.setQuantity(0);
      expect(store.quantity()).toBe(1);

      store.setQuantity(99);
      expect(store.quantity()).toBe(12);
    });

    it('ignores a value that is not offered', async () => {
      await load(product('p001'));

      store.selectOption('capacity', '512GB');

      expect(store.selectedOptions()).toEqual({ color: '曜石黑', capacity: '128GB' });
    });

    it('replaces a later selection that no longer exists, keeping the selection complete', async () => {
      const shirt = product('s001', [
        { sku: 'red-s', options: { color: '紅', size: 'S' }, stock: 1 },
        { sku: 'blue-m', options: { color: '藍', size: 'M' }, stock: 1 },
      ]);
      await load(shirt);

      store.selectOption('color', '藍');

      expect(store.selectedOptions()).toEqual({ color: '藍', size: 'M' });
      expect(store.selectedVariant()?.sku).toBe('blue-m');
    });

    it("resets to the new product's default when the product changes", async () => {
      const id = signal('p001');
      connect(id);
      TestBed.tick();
      httpTesting.expectOne('/api/products/p001').flush(product('p001'));
      await settle();
      store.selectOption('capacity', '256GB');
      store.setQuantity(3);

      id.set('p002');
      TestBed.tick();
      httpTesting
        .expectOne('/api/products/p002')
        .flush(product('p002', [{ sku: 'only', options: { color: '銀' }, stock: 3 }]));
      await settle();

      expect(store.selectedOptions()).toEqual({ color: '銀' });
      expect(store.price()).toBe(24900);
      expect(store.quantity()).toBe(1);
    });
  });
});
