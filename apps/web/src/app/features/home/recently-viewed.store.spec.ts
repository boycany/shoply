import { ApplicationRef, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Observable, of, throwError } from 'rxjs';

import type { Product } from '@shoply/shared-types';

import { ProductsApi } from '../../data-access/products.api';
import { RecentlyViewedStore } from '../../stores/recently-viewed.store';
import { RecentlyViewedProductsStore } from './recently-viewed.store';

describe('RecentlyViewedProductsStore', () => {
  const api = { getProductsByIds: vi.fn() };
  const rememberShown = vi.fn();

  function create(
    ids: string[],
    answer: Observable<Product[]>,
    shownOnHome?: number,
  ): InstanceType<typeof RecentlyViewedProductsStore> {
    api.getProductsByIds.mockReset().mockReturnValue(answer);
    rememberShown.mockReset();
    TestBed.configureTestingModule({
      providers: [
        RecentlyViewedProductsStore,
        { provide: ProductsApi, useValue: api },
        {
          provide: RecentlyViewedStore,
          useValue: { ids: signal(ids), shownOnHome: signal(shownOnHome), rememberShown },
        },
      ],
    });
    return TestBed.inject(RecentlyViewedProductsStore);
  }

  async function settle(): Promise<void> {
    await TestBed.inject(ApplicationRef).whenStable();
  }

  const products = (...ids: string[]) => ids.map((id) => ({ id }) as Product);

  it('asks for nothing when no product was viewed', async () => {
    const store = create([], of([]));
    await settle();

    expect(api.getProductsByIds).not.toHaveBeenCalled();
    expect(store.pendingCount()).toBe(0);
  });

  it('shows the latest four of those that still exist', async () => {
    const store = create(['a', 'gone', 'b', 'c', 'd', 'e'], of(products('a', 'b', 'c', 'd', 'e')));
    expect(store.pendingCount()).toBe(4);
    await settle();

    expect(store.products().map(({ id }) => id)).toEqual(['a', 'b', 'c', 'd']);
    expect(store.pendingCount()).toBe(0);
  });

  it('keeps room only for as many as last time, so the back button finds its place', async () => {
    const store = create(['new', 'a'], of(products('new', 'a')), 1);
    expect(store.pendingCount()).toBe(1);
    await settle();

    expect(store.products()).toHaveLength(2);
    expect(rememberShown).toHaveBeenLastCalledWith(2);
  });

  it('is empty after an error', async () => {
    const store = create(
      ['a'],
      throwError(() => new Error('Offline')),
    );
    await settle();

    expect(store.products()).toEqual([]);
    expect(store.pendingCount()).toBe(0);
  });
});
