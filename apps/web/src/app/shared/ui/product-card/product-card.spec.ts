import { PRECONNECT_CHECK_BLOCKLIST } from '@angular/common';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import type { Product } from '@shoply/shared-types';

import { ProductCard } from './product-card';

function product(overrides: Partial<Product> = {}): Product {
  return {
    id: 'p001',
    name: 'Nova X5 智慧型手機',
    brand: 'Nova',
    promoText: null,
    description: '6.5 吋螢幕、三鏡頭相機。',
    highlights: [],
    images: ['https://example.com/p001-1.jpg', 'https://example.com/p001-2.jpg'],
    categoryId: 'c-smartphone',
    price: 24900,
    originalPrice: null,
    tags: [],
    variants: [{ sku: 'p001-a', options: { color: '曜石黑' }, stock: 3 }],
    rating: 4,
    reviewCount: 1203,
    soldCount: 9800,
    createdAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('ProductCard', () => {
  let fixture: ComponentFixture<ProductCard>;
  let host: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        // The fake image URLs have no preconnect tag in tests; skip NgOptimizedImage's check.
        { provide: PRECONNECT_CHECK_BLOCKLIST, useValue: ['https://example.com'] },
      ],
    });
  });

  function render(current: Product): void {
    fixture = TestBed.createComponent(ProductCard);
    fixture.componentRef.setInput('product', current);
    host = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  }

  /** The text users see, with runs of spaces collapsed the way a browser does. */
  function text(selector?: string): string {
    const element = selector ? host.querySelector(selector) : host;
    return element?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
  }

  it('links the name to the product page', () => {
    render(product());

    const link = host.querySelector('h2 a');
    expect(link?.textContent).toBe('Nova X5 智慧型手機');
    expect(link?.getAttribute('href')).toBe('/products/p001');
  });

  it('shows the first image, hidden from screen readers since the name says the same', () => {
    render(product());

    expect(host.querySelector('img')?.getAttribute('src')).toBe('https://example.com/p001-1.jpg');
    expect(host.querySelector('img')?.getAttribute('alt')).toBe('');
  });

  it('shows a single price without "起"', () => {
    render(product());

    expect(text()).toContain('NT$24,900');
    expect(text()).not.toContain('起');
  });

  it('adds "起" when a variant costs more', () => {
    render(
      product({
        variants: [
          { sku: 'p001-a', options: {}, stock: 3 },
          { sku: 'p001-b', options: {}, price: 27900, stock: 3 },
        ],
      }),
    );

    expect(text()).toContain('NT$24,900 起');
  });

  it('strikes through a higher original price, labelled for screen readers', () => {
    render(product({ originalPrice: 26900 }));

    expect(text('s')).toBe('原價 NT$26,900');
  });

  it('hides an original price that is no discount', () => {
    render(product({ originalPrice: 24900 }));

    expect(host.querySelector('s')).toBeNull();
  });

  it('shows the rating with one decimal, the number of reviews and the sales', () => {
    render(product());

    expect(text()).toContain('4.0');
    expect(text()).toContain('(1,203)');
    expect(text()).toContain('已售 9,800');
  });

  it('lists the tags, and no empty list without them', () => {
    render(product({ tags: [{ type: 'coupon', label: '折價券' }] }));
    expect(text('ul')).toBe('折價券');

    render(product());
    expect(host.querySelector('ul')).toBeNull();
  });

  it('is marked sold out only when every variant is', () => {
    const soldOut = { sku: 'p001-a', options: {}, stock: 0 };
    render(product({ variants: [soldOut, { ...soldOut, sku: 'p001-b', stock: 1 }] }));
    expect(text()).not.toContain('已售完');

    render(product({ variants: [soldOut] }));
    expect(text()).toContain('已售完');
  });
});
