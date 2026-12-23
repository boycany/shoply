import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import type { Page, Product } from '@shoply/shared-types';

import { PAGE_SIZE, ProductListStore, type ProductListQuery } from './product-list.store';

const FIRST_PAGE: ProductListQuery = { categoryId: 'c-3c', sort: 'relevance', page: 1 };
const FIRST_PAGE_URL = `/api/products?categoryId=c-3c&sort=relevance&page=1&pageSize=${PAGE_SIZE}`;

/** Only the ID matters here; the cards have their own tests. */
function result(ids: string[], total: number): Page<Product> {
  return { items: ids.map((id) => ({ id }) as Product), total, page: 1, pageSize: PAGE_SIZE };
}

describe('ProductListStore', () => {
  let store: InstanceType<typeof ProductListStore>;
  let httpTesting: HttpTestingController;
  const query = signal<ProductListQuery | null>(FIRST_PAGE);

  beforeEach(() => {
    query.set(FIRST_PAGE);
    TestBed.configureTestingModule({
      // In the app the list pages provide this store; here the test injector does.
      providers: [ProductListStore, provideHttpClient(), provideHttpClientTesting()],
    });
    store = TestBed.inject(ProductListStore);
    httpTesting = TestBed.inject(HttpTestingController);
    // Given a signal, rxMethod needs an injection context (the pages call it in a constructor).
    TestBed.runInInjectionContext(() => store.connectQuery(query));
    TestBed.tick();
  });

  afterEach(() => {
    httpTesting.verify();
  });

  /** The resource hands its result over through a Promise; wait until it has settled. */
  async function settle(): Promise<void> {
    await TestBed.inject(ApplicationRef).whenStable();
  }

  async function answer(url: string, body: Page<Product>): Promise<void> {
    httpTesting.expectOne(url).flush(body);
    await settle();
  }

  async function fail(): Promise<void> {
    httpTesting.expectOne(FIRST_PAGE_URL).flush(null, { status: 500, statusText: 'Server Error' });
    await settle();
  }

  it('loads the page asked for, then has its products', async () => {
    expect(store.listState()).toBe('loading');
    expect(store.total()).toBeUndefined();

    await answer(FIRST_PAGE_URL, result(['p001', 'p002'], 27));

    expect(store.listState()).toBe('ready');
    expect(store.products().map((product) => product.id)).toEqual(['p001', 'p002']);
    expect(store.total()).toBe(27);
  });

  it.each([
    [1, 1],
    [PAGE_SIZE, 1],
    [PAGE_SIZE + 1, 2],
    [27, 3],
  ])('spreads %i products over %i page(s)', async (total, pageCount) => {
    await answer(FIRST_PAGE_URL, result(['p001'], total));

    expect(store.pageCount()).toBe(pageCount);
  });

  it('loads again when the query changes, without showing the old products meanwhile', async () => {
    await answer(FIRST_PAGE_URL, result(['p001'], 27));

    query.set({ ...FIRST_PAGE, sort: 'newest', page: 2 });
    TestBed.tick();

    expect(store.listState()).toBe('loading');
    expect(store.products()).toEqual([]);
    expect(store.sort()).toBe('newest');
    expect(store.page()).toBe(2);
    await answer(
      `/api/products?categoryId=c-3c&sort=newest&page=2&pageSize=${PAGE_SIZE}`,
      result(['p013'], 27),
    );
    expect(store.products().map((product) => product.id)).toEqual(['p013']);
  });

  it('is empty when nothing matches', async () => {
    await answer(FIRST_PAGE_URL, result([], 0));

    expect(store.listState()).toBe('empty');
  });

  it('is out of range when products match, but none on this page', async () => {
    await answer(FIRST_PAGE_URL, result([], 27));

    expect(store.listState()).toBe('outOfRange');
  });

  it('is in error when the request fails, and loading again on reload', async () => {
    await fail();
    expect(store.listState()).toBe('error');

    store.reload();
    TestBed.tick();
    expect(store.listState()).toBe('loading');

    await answer(FIRST_PAGE_URL, result(['p001'], 1));
    expect(store.listState()).toBe('ready');
  });

  it('asks for nothing without a query', async () => {
    await answer(FIRST_PAGE_URL, result(['p001'], 1));

    query.set(null);
    TestBed.tick();
    await settle();

    // httpTesting.verify() in afterEach fails the test if a request was sent.
    expect(store.products()).toEqual([]);
  });
});
