import { PRECONNECT_CHECK_BLOCKLIST } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { signal, type WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';

import type { Product } from '@shoply/shared-types';

import { CartStore } from '../../stores/cart.store';
import { NotificationStore } from '../../stores/notification.store';
import { RecentlyViewedStore } from '../../stores/recently-viewed.store';
import { ProductDetailPage } from './product-detail-page';
import { ProductDetailStore, type ProductPageState } from './product-detail.store';

function product(overrides: Partial<Product> = {}): Product {
  return {
    id: 'p001',
    name: 'Nova X5 智慧型手機',
    brand: 'Nova',
    promoText: '限時加贈原廠保護殼',
    description: '6.5 吋螢幕、三鏡頭相機。',
    highlights: [],
    images: ['https://example.com/p001-1.jpg'],
    categoryId: 'c-smartphone',
    price: 24900,
    originalPrice: 26900,
    tags: [],
    variants: [],
    rating: 4.6,
    reviewCount: 1,
    soldCount: 1,
    createdAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('ProductDetailPage', () => {
  let fixture: ComponentFixture<ProductDetailPage>;
  let host: HTMLElement;
  let selectOption: ReturnType<typeof vi.fn>;
  let isSelectedSoldOut: WritableSignal<boolean>;
  let lowStock: WritableSignal<number | undefined>;
  let setQuantity: ReturnType<typeof vi.fn>;
  let reload: ReturnType<typeof vi.fn>;
  let addItem: ReturnType<typeof vi.fn>;
  let isPending: WritableSignal<boolean>;
  let addViewed: ReturnType<typeof vi.fn>;

  /** Renders the page with a fake store; loading and selection are tested in the store. */
  function render(current: Product | undefined, pageState: ProductPageState = 'ready'): void {
    selectOption = vi.fn();
    isSelectedSoldOut = signal(false);
    lowStock = signal(undefined);
    setQuantity = vi.fn();
    reload = vi.fn();
    addItem = vi.fn().mockResolvedValue(undefined);
    isPending = signal(false);
    addViewed = vi.fn();
    TestBed.overrideComponent(ProductDetailPage, {
      set: {
        providers: [
          {
            provide: ProductDetailStore,
            useValue: {
              product: signal(current),
              price: signal(current?.price),
              savings: signal(
                current?.originalPrice != null && current.originalPrice > current.price
                  ? current.originalPrice - current.price
                  : undefined,
              ),
              optionGroups: signal([
                {
                  key: 'color',
                  choices: [
                    { value: '曜石黑', status: 'available' },
                    { value: '珍珠白', status: 'available' },
                  ],
                },
              ]),
              selectedOptions: signal({ color: '曜石黑' }),
              selectOption,
              isSelectedSoldOut,
              selectedVariant: signal({ sku: 'p001-blk', options: {}, price: null, stock: 5 }),
              quantity: signal(1),
              maxQuantity: signal(20),
              lowStock,
              setQuantity,
              pageState: signal(pageState),
              reload,
              connectProductId: () => undefined,
            },
          },
        ],
      },
    });

    TestBed.configureTestingModule({
      // The fake image URLs below have no preconnect tag in tests; skip NgOptimizedImage's check.
      providers: [
        { provide: PRECONNECT_CHECK_BLOCKLIST, useValue: ['https://example.com'] },
        { provide: RecentlyViewedStore, useValue: { add: addViewed } },
        { provide: CartStore, useValue: { addItem, isPending: () => isPending() } },
        // For the "回首頁" link on the not found message.
        provideRouter([]),
      ],
    });
    fixture = TestBed.createComponent(ProductDetailPage);
    fixture.componentRef.setInput('id', current?.id ?? 'p999');
    host = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  }

  it('shows the name as the page heading, with the promo text', () => {
    render(product());

    expect(host.querySelector('h1')?.textContent?.trim()).toBe('Nova X5 智慧型手機');
    expect(host.textContent).toContain('限時加贈原廠保護殼');
  });

  it('lists the highlights', () => {
    render(product({ highlights: ['全天候續航', '三鏡頭相機'] }));
    const items = [...host.querySelectorAll('section li')].map((item) => item.textContent);
    expect(items).toEqual(['全天候續航', '三鏡頭相機']);
  });

  it('leaves out the list when a product has no highlights', () => {
    render(product());

    expect(host.querySelector('section ul')).toBeNull();
  });

  it('formats the price in New Taiwan dollars without decimals', () => {
    render(product());

    expect(host.querySelector('.text-price')?.textContent?.trim()).toBe('NT$24,900');
  });

  it('shows a higher original price struck through and labelled for screen readers', () => {
    render(product());

    const original = host.querySelector('s');
    expect(original?.textContent).toContain('NT$26,900');
    expect(original?.querySelector('.sr-only')?.textContent).toBe('原價');
  });

  it('hides the original price and the savings badge when there is no discount', () => {
    render(product({ originalPrice: null }));

    expect(host.querySelector('s')).toBeNull();
    expect(host.querySelector('app-badge')).toBeNull();
  });

  it('shows the savings in a badge', () => {
    render(product());

    expect(host.querySelector('app-badge')?.textContent?.trim()).toBe('省 NT$2,000');
  });

  it('shows the first image with the product name as its alt text', () => {
    render(product());

    const image = host.querySelector('img');
    expect(image?.getAttribute('src')).toBe('https://example.com/p001-1.jpg');
    expect(image?.getAttribute('alt')).toBe('Nova X5 智慧型手機');
  });

  it('passes the picked option to the store', () => {
    render(product());

    host.querySelector<HTMLInputElement>('input[value="珍珠白"]')?.click();

    expect(selectOption).toHaveBeenCalledWith('color', '珍珠白');
  });

  it('says when the selected variant is sold out', () => {
    render(product());
    expect(host.textContent).not.toContain('此規格已售完');

    isSelectedSoldOut.set(true);
    fixture.detectChanges();

    expect(host.textContent).toContain('此規格已售完');
  });

  it('passes a quantity change to the store', () => {
    render(product());

    const quantity = host.querySelector<HTMLSelectElement>('app-quantity-select select');
    if (!quantity) {
      throw new Error('No quantity dropdown');
    }
    quantity.value = '2';
    quantity.dispatchEvent(new Event('change'));

    expect(setQuantity).toHaveBeenCalledWith(2);
  });

  it('shows a low-stock hint', () => {
    render(product());
    expect(host.textContent).not.toContain('僅剩');

    lowStock.set(3);
    fixture.detectChanges();

    expect(host.textContent).toContain('僅剩 3 件');
  });

  it('disables the quantity dropdown when the selected variant is sold out', () => {
    render(product());
    isSelectedSoldOut.set(true);
    fixture.detectChanges();

    expect(host.querySelector<HTMLSelectElement>('app-quantity-select select')?.disabled).toBe(
      true,
    );
  });

  describe('adding to the cart', () => {
    function button(): HTMLButtonElement {
      return host.querySelector('button[appButton]') as HTMLButtonElement;
    }

    it('adds the chosen variant and quantity, and says so', async () => {
      render(product());

      button().click();
      await fixture.whenStable();

      expect(addItem).toHaveBeenCalledWith({ productId: 'p001', sku: 'p001-blk', quantity: 1 });
      expect(TestBed.inject(NotificationStore).info()?.text).toBe('已加入購物車');
    });

    it('explains why it failed', async () => {
      render(product());
      const details = { sku: 'p001-blk', availableStock: 5, quantityInCart: 5 };
      addItem.mockRejectedValue(
        new HttpErrorResponse({ status: 409, error: { code: 'INSUFFICIENT_STOCK', details } }),
      );

      button().click();
      await fixture.whenStable();

      const notifications = TestBed.inject(NotificationStore);
      expect(notifications.error()?.text).toBe('庫存只剩 5 件，購物車已有 5 件。');
      expect(notifications.info()).toBeNull();
    });

    it('ignores clicks while adding, but keeps the focus', () => {
      render(product());
      isPending.set(true);
      fixture.detectChanges();

      button().click();

      expect(addItem).not.toHaveBeenCalled();
      expect(button().textContent?.trim()).toBe('加入中…');
      expect(button().getAttribute('aria-disabled')).toBe('true');
      expect(button().disabled).toBe(false);
    });

    it('cannot add a sold-out variant', () => {
      render(product());
      isSelectedSoldOut.set(true);
      fixture.detectChanges();

      expect(button().disabled).toBe(true);
      expect(button().textContent?.trim()).toBe('已售完');
    });
  });

  it('remembers a product that was shown', () => {
    render(product());

    expect(addViewed).toHaveBeenCalledExactlyOnceWith('p001');
  });

  it('does not remember a product that was not found', () => {
    render(undefined, 'notFound');

    expect(addViewed).not.toHaveBeenCalled();
  });

  it('sets the browser tab title', () => {
    render(product());

    expect(TestBed.inject(Title).getTitle()).toBe('Nova X5 智慧型手機 | Shoply');
  });

  describe('before the product is ready', () => {
    beforeEach(() => {
      // What the router sets before the page decides; the document is shared between tests.
      // Set directly: TestBed.inject() here would set up the test module before render()
      // overrides the component, which TestBed does not allow.
      document.title = '商品 | Shoply';
    });

    it('shows a skeleton while loading, announced to screen readers', () => {
      render(undefined, 'loading');

      expect(host.querySelector('app-product-detail-skeleton')).not.toBeNull();
      expect(host.querySelector('[role="status"]')?.textContent?.trim()).toBe('商品載入中…');
      expect(host.querySelector('h1')).toBeNull();
    });

    it('says the product was not found, and sets that as the title', () => {
      render(undefined, 'notFound');

      expect(host.querySelector('h1')?.textContent?.trim()).toBe('找不到這個商品');
      expect(host.querySelector('a')?.getAttribute('href')).toBe('/');
      expect(TestBed.inject(Title).getTitle()).toBe('找不到商品 | Shoply');
    });

    it('offers a retry after a load error, keeping the route title', () => {
      render(undefined, 'error');

      expect(host.querySelector('h1')?.textContent?.trim()).toBe('暫時無法載入');
      host.querySelector<HTMLButtonElement>('app-load-error button')?.click();

      expect(reload).toHaveBeenCalledOnce();
      expect(TestBed.inject(Title).getTitle()).toBe('商品 | Shoply');
    });
  });
});
