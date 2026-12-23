import { PRECONNECT_CHECK_BLOCKLIST } from '@angular/common';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

import type { Product, SortOption } from '@shoply/shared-types';

import { ProductList } from './product-list';
import { PAGE_SIZE, ProductListStore, type ProductListState } from './product-list.store';

function product(id: string): Product {
  return {
    id,
    name: `商品 ${id}`,
    brand: 'Brand',
    promoText: null,
    description: 'A product for tests.',
    highlights: [],
    images: [`https://example.com/${id}.jpg`],
    categoryId: 'c-a',
    price: 100,
    originalPrice: null,
    tags: [],
    variants: [{ sku: `${id}-a`, options: {}, stock: 1 }],
    rating: 4,
    reviewCount: 1,
    soldCount: 1,
    createdAt: '2026-01-01T00:00:00.000Z',
  };
}

interface ListValues {
  listState: ProductListState;
  products?: Product[];
  total?: number;
  pageCount?: number;
  page?: number;
  sort?: SortOption;
}

describe('ProductList', () => {
  let fixture: ComponentFixture<ProductList>;
  let host: HTMLElement;
  let reload: ReturnType<typeof vi.fn>;

  /** Renders the list with a fake store; what leads to each state is tested in the store. */
  function render(values: ListValues): void {
    reload = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: PRECONNECT_CHECK_BLOCKLIST, useValue: ['https://example.com'] },
        {
          provide: ProductListStore,
          useValue: {
            listState: signal(values.listState),
            products: signal(values.products ?? []),
            total: signal(values.total),
            pageCount: signal(values.pageCount ?? 1),
            page: signal(values.page ?? 1),
            sort: signal(values.sort ?? 'relevance'),
            reload,
          },
        },
      ],
    });
    fixture = TestBed.createComponent(ProductList);
    host = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  }

  function status(): string | undefined {
    return host.querySelector('[role="status"]')?.textContent?.trim();
  }

  function sortSelect(): HTMLSelectElement | null {
    return host.querySelector('select');
  }

  it('shows the cards, the total and the pagination', () => {
    render({
      listState: 'ready',
      products: [product('p001'), product('p002')],
      total: 27,
      pageCount: 3,
      page: 2,
    });

    expect(host.querySelectorAll('app-product-card')).toHaveLength(2);
    expect(status()).toBe('共 27 件商品');
    expect(host.querySelector('[aria-current="page"]')?.textContent?.trim()).toBe('2');
  });

  it('shows a skeleton the size of a page while loading, and says so to screen readers', () => {
    render({ listState: 'loading' });

    expect(status()).toBe('商品載入中…');
    expect(host.querySelectorAll('[aria-hidden="true"] .aspect-305\\/375')).toHaveLength(PAGE_SIZE);
    expect(host.querySelector('app-product-card')).toBeNull();
    expect(host.querySelector('app-pagination')).toBeNull();
  });

  it('selects the current sort, and names the default order as the page asks', () => {
    render({ listState: 'ready', products: [product('p001')], total: 1, sort: 'price-asc' });
    fixture.componentRef.setInput('relevanceLabel', '相關性');
    fixture.detectChanges();

    const options = Array.from(sortSelect()?.options ?? []).map((option) => option.text.trim());
    expect(options).toEqual(['相關性', '最新上架', '價格低到高', '價格高到低']);
    expect(sortSelect()?.value).toBe('price-asc');
    expect(sortSelect()?.labels?.[0].textContent).toContain('排序');
  });

  it.each([
    ['newest', 'newest'],
    ['relevance', null],
  ])('puts the sort "%s" in the URL and goes back to the first page', (value, expected) => {
    render({ listState: 'ready', products: [product('p001')], total: 1, sort: 'price-asc' });
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    const select = sortSelect() as HTMLSelectElement;
    select.value = value;
    select.dispatchEvent(new Event('change'));

    expect(navigate).toHaveBeenCalledWith([], {
      queryParams: { sort: expected, page: null },
      queryParamsHandling: 'merge',
    });
  });

  it('explains an empty list, without a sort dropdown', () => {
    render({ listState: 'empty', total: 0 });
    fixture.componentRef.setInput('emptyHeading', '找不到符合的商品');
    fixture.detectChanges();

    expect(host.querySelector('h2')?.textContent?.trim()).toBe('找不到符合的商品');
    expect(sortSelect()).toBeNull();
  });

  it('links back to the first page when the page is too far', () => {
    render({ listState: 'outOfRange', total: 27, pageCount: 3, page: 9 });

    expect(host.querySelector('h2')?.textContent?.trim()).toBe('這一頁沒有商品');
    expect(host.textContent).toContain('總共只有 3 頁');
    expect(host.querySelector('a')?.getAttribute('href')).toBe('/');
  });

  it('offers a retry after a load error, below the heading of the page', () => {
    render({ listState: 'error' });

    expect(host.querySelector('h1')).toBeNull();
    expect(host.querySelector('h2')?.textContent?.trim()).toBe('暫時無法載入');
    host.querySelector<HTMLButtonElement>('app-load-error button')?.click();

    expect(reload).toHaveBeenCalledOnce();
  });
});
