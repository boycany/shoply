import { PRECONNECT_CHECK_BLOCKLIST } from '@angular/common';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';

import type { Product } from '@shoply/shared-types';

import { NearViewport } from '../../shared/directives/near-viewport';
import { RecommendationsStore } from '../../stores/recommendations.store';
import { Recommendations } from './recommendations';

function product(id: string): Product {
  return {
    id,
    name: `商品 ${id}`,
    brand: 'Nova',
    promoText: null,
    description: '',
    highlights: [],
    images: [`https://example.com/${id}.jpg`],
    categoryId: 'c-3c',
    price: 100,
    originalPrice: null,
    tags: [],
    variants: [],
    rating: 5,
    reviewCount: 1,
    soldCount: 1,
    createdAt: '2026-01-01T00:00:00.000Z',
  };
}

describe('Recommendations', () => {
  let fixture: ComponentFixture<Recommendations>;
  let host: HTMLElement;
  const store = {
    products: signal<Product[]>([]),
    hasMore: signal(false),
    isLoading: signal(false),
    hasError: signal(false),
    loadsByItself: signal(false),
    waitsForUser: signal(false),
    loadMore: vi.fn(),
  };

  beforeEach(() => {
    store.products.set([]);
    store.hasMore.set(false);
    store.isLoading.set(false);
    store.hasError.set(false);
    store.loadsByItself.set(false);
    store.waitsForUser.set(false);
    store.loadMore.mockReset();
    TestBed.configureTestingModule({
      providers: [
        { provide: PRECONNECT_CHECK_BLOCKLIST, useValue: ['https://example.com'] },
        { provide: RecommendationsStore, useValue: store },
        provideRouter([]),
      ],
    });
    fixture = TestBed.createComponent(Recommendations);
    fixture.componentRef.setInput('title', '為你推薦');
    host = fixture.nativeElement as HTMLElement;
    document.body.append(host);
  });

  function names(): (string | undefined)[] {
    return [...host.querySelectorAll('h3')].map((heading) => heading.textContent?.trim());
  }

  function button(): HTMLButtonElement | null {
    return host.querySelector('button');
  }

  it('leaves out products that are on the page already', () => {
    store.products.set([product('a'), product('b'), product('c')]);
    fixture.componentRef.setInput('exclude', new Set(['b']));
    fixture.detectChanges();

    expect(names()).toEqual(['商品 a', '商品 c']);
    expect(host.querySelector('[role="status"]')?.textContent).toContain('已顯示 2 件推薦商品');
  });

  it('shows only full rows while there are more to come', () => {
    store.products.set(['a', 'b', 'c', 'd', 'e', 'f'].map(product));
    store.hasMore.set(true);
    fixture.detectChanges();
    expect(names().length).toBe(4);

    store.hasMore.set(false);
    fixture.detectChanges();
    expect(names().length).toBe(6);
  });

  it('loads more when its end comes near', () => {
    store.loadsByItself.set(true);
    fixture.detectChanges();
    expect(button()).toBeNull();

    const end = fixture.debugElement.query(By.directive(NearViewport));
    end.injector.get(NearViewport).appNearViewport.emit();

    expect(store.loadMore).toHaveBeenCalledOnce();
  });

  it('has a button once it no longer loads by itself, and moves on to the new products', async () => {
    store.products.set([product('a')]);
    store.waitsForUser.set(true);
    fixture.detectChanges();
    expect(button()?.textContent?.trim()).toBe('載入更多');
    button()?.focus();
    button()?.click();
    expect(store.loadMore).toHaveBeenCalledOnce();

    // What the real store does: loading, and then the last products.
    store.isLoading.set(true);
    store.waitsForUser.set(false);
    fixture.detectChanges();
    expect(button()?.textContent?.trim()).toBe('載入中…');
    expect(document.activeElement).toBe(button());
    button()?.click();
    expect(store.loadMore).toHaveBeenCalledOnce();

    store.isLoading.set(false);
    store.products.set([product('a'), product('b')]);
    await fixture.whenStable();

    expect(button()).toBeNull();
    expect(document.activeElement?.textContent).toBe('商品 b');
  });

  it('does not move the focus when products arrive by themselves', async () => {
    store.products.set([product('a')]);
    fixture.detectChanges();
    const before = document.activeElement;

    store.products.set([product('a'), product('b')]);
    await fixture.whenStable();

    expect(document.activeElement).toBe(before);
  });

  it('says that loading failed, and offers to try again', () => {
    store.hasError.set(true);
    store.waitsForUser.set(true);
    fixture.detectChanges();

    expect(host.querySelector('[role="alert"]')?.textContent).toContain('暫時無法載入');
    expect(button()?.textContent?.trim()).toBe('重試');
  });
});
