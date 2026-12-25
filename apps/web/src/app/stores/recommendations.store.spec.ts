import { TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';

import type { Page, Product } from '@shoply/shared-types';

import { ProductsApi } from '../data-access/products.api';
import {
  AUTO_LOADED_PAGES,
  RECOMMENDATIONS_PAGE_SIZE,
  RecommendationsStore,
} from './recommendations.store';

function pageOf(page: number, total: number, ids: string[]): Page<Product> {
  const items = ids.map((id) => ({ id }) as Product);
  return { items, total, page, pageSize: RECOMMENDATIONS_PAGE_SIZE };
}

describe('RecommendationsStore', () => {
  const api = { getProducts: vi.fn() };
  let store: InstanceType<typeof RecommendationsStore>;

  beforeEach(() => {
    vi.resetAllMocks();
    TestBed.configureTestingModule({ providers: [{ provide: ProductsApi, useValue: api }] });
    store = TestBed.inject(RecommendationsStore);
  });

  function ids(): string[] {
    return store.products().map(({ id }) => id);
  }

  it('asks for nothing by itself', () => {
    expect(api.getProducts).not.toHaveBeenCalled();
    expect(store.loadsByItself()).toBe(true);
  });

  it('adds page after page, until there are no more', () => {
    api.getProducts.mockReturnValueOnce(of(pageOf(1, 15, ['a', 'b'])));
    store.loadMore();
    expect(api.getProducts).toHaveBeenLastCalledWith({ page: 1, pageSize: 12 });
    expect(store.hasMore()).toBe(true);

    api.getProducts.mockReturnValueOnce(of(pageOf(2, 15, ['c'])));
    store.loadMore();
    expect(api.getProducts).toHaveBeenLastCalledWith({ page: 2, pageSize: 12 });
    expect(ids()).toEqual(['a', 'b', 'c']);
    expect(store.hasMore()).toBe(false);

    store.loadMore();
    expect(api.getProducts).toHaveBeenCalledTimes(2);
  });

  it('shows a product once, even when it has moved to the next page meanwhile', () => {
    api.getProducts.mockReturnValueOnce(of(pageOf(1, 30, ['a', 'b'])));
    api.getProducts.mockReturnValueOnce(of(pageOf(2, 30, ['b', 'c'])));
    store.loadMore();
    store.loadMore();

    expect(ids()).toEqual(['a', 'b', 'c']);
  });

  it('asks once, however often it is told to while a page is on its way', () => {
    const answer = new Subject<Page<Product>>();
    api.getProducts.mockReturnValue(answer);

    store.loadMore();
    store.loadMore();

    expect(api.getProducts).toHaveBeenCalledOnce();
    expect(store.isLoading()).toBe(true);
    expect(store.loadsByItself()).toBe(false);
  });

  it('stops loading by itself after a few pages, while the user can go on', () => {
    api.getProducts.mockImplementation(({ page }: { page: number }) =>
      of(pageOf(page, 100, [`p${page}`])),
    );
    for (let page = 1; page < AUTO_LOADED_PAGES; page++) {
      store.loadMore();
      expect(store.loadsByItself()).toBe(true);
      expect(store.waitsForUser()).toBe(false);
    }

    store.loadMore();
    expect(store.loadsByItself()).toBe(false);
    expect(store.waitsForUser()).toBe(true);
  });

  it('keeps what it has after an error, and tries the same page again when told', () => {
    api.getProducts.mockReturnValueOnce(of(pageOf(1, 30, ['a'])));
    store.loadMore();
    api.getProducts.mockReturnValueOnce(throwError(() => new Error('Offline')));
    store.loadMore();

    expect(ids()).toEqual(['a']);
    expect(store.hasError()).toBe(true);
    expect(store.loadsByItself()).toBe(false);
    expect(store.waitsForUser()).toBe(true);

    api.getProducts.mockReturnValueOnce(of(pageOf(2, 30, ['b'])));
    store.loadMore();
    expect(api.getProducts).toHaveBeenLastCalledWith({ page: 2, pageSize: 12 });
    expect(ids()).toEqual(['a', 'b']);
    expect(store.hasError()).toBe(false);
  });
});
