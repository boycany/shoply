import { PRECONNECT_CHECK_BLOCKLIST } from '@angular/common';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';

import type { HomeSection, Product } from '@shoply/shared-types';

import { HomeStore, type HomeState } from '../../stores/home.store';
import { RecommendationsStore } from '../../stores/recommendations.store';
import { HomePage } from './home-page';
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

describe('HomePage', () => {
  let fixture: ComponentFixture<HomePage>;
  let host: HTMLElement;
  const reload = vi.fn();

  function render(homeState: HomeState, sections: HomeSection[] = []): void {
    reload.mockReset();
    TestBed.configureTestingModule({
      providers: [
        { provide: PRECONNECT_CHECK_BLOCKLIST, useValue: ['https://example.com'] },
        {
          provide: HomeStore,
          useValue: { homeState: signal(homeState), sections: signal(sections), reload },
        },
        {
          provide: RecommendationsStore,
          useValue: {
            products: signal([]),
            hasMore: signal(false),
            isLoading: signal(false),
            hasError: signal(false),
            loadsByItself: signal(false),
            waitsForUser: signal(false),
          },
        },
        provideRouter([]),
      ],
    });
    fixture = TestBed.createComponent(HomePage);
    host = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  }

  function row(id: string): HomeSection {
    return { id, type: 'product-row', title: `標題 ${id}`, products: [product(id)] };
  }

  it('shows the sections in the order of the API', () => {
    render('ready', [row('b'), row('a')]);

    const titles = [...host.querySelectorAll('h2')].map((heading) => heading.textContent);
    expect(titles).toEqual(['標題 b', '標題 a']);
    expect(host.querySelector('h3')?.textContent?.trim()).toBe('商品 b');
  });

  it('gives the product wall the products that are shown already', () => {
    render('ready', [
      row('a'),
      { id: 'wall', type: 'recommendations', title: '為你推薦' },
      row('b'),
    ]);

    const wall = fixture.debugElement.query(By.directive(Recommendations));
    expect((wall.componentInstance as Recommendations).exclude()).toEqual(new Set(['a', 'b']));
  });

  it('leaves out a type it does not know, and shows the rest', () => {
    const fromTheFuture = { id: 'video', type: 'video' } as unknown as HomeSection;
    render('ready', [fromTheFuture, row('a')]);

    expect(host.querySelectorAll('h2').length).toBe(1);
  });

  it.each(['loading', 'ready', 'error'] as const)('has one h1 when %s', (state) => {
    render(state);

    expect(host.querySelectorAll('h1').length).toBe(1);
  });

  it('says that it is loading', () => {
    render('loading');

    expect(host.querySelector('[role="status"]')?.textContent).toBe('首頁載入中…');
  });

  it('offers a retry after an error', () => {
    render('error');

    host.querySelector<HTMLButtonElement>('app-load-error button')?.click();

    expect(reload).toHaveBeenCalledOnce();
  });
});
