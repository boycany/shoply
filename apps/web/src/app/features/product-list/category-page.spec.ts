import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { provideRouter, TitleStrategy, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import type { Category } from '@shoply/shared-types';

import { ShoplyTitleStrategy } from '../../core/title/shoply-title-strategy';
import { CategoryPage } from './category-page';
import { PAGE_SIZE } from './product-list.store';

const CATEGORIES: Category[] = [
  { id: 'c-3c', name: '3C 家電', parentId: null, ancestors: [] },
  { id: 'c-phone', name: '手機與平板', parentId: 'c-3c', ancestors: ['c-3c'] },
  { id: 'c-tablet', name: '平板電腦', parentId: 'c-phone', ancestors: ['c-3c', 'c-phone'] },
];

/** The page with the real router and stores; only the HTTP answers are made up. */
describe('CategoryPage', () => {
  let harness: RouterTestingHarness;
  let httpTesting: HttpTestingController;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(
          [{ path: 'categories/:id', title: '商品分類', component: CategoryPage }],
          withComponentInputBinding(),
        ),
        { provide: TitleStrategy, useExisting: ShoplyTitleStrategy },
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    harness = await RouterTestingHarness.create();
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  async function settle(): Promise<void> {
    await TestBed.inject(ApplicationRef).whenStable();
    harness.detectChanges();
  }

  /** Answers the pending product request with an empty page, returning its query. */
  function answerProducts(): string {
    const request = httpTesting.expectOne((candidate) => candidate.url === '/api/products');
    request.flush({ items: [], total: 0, page: 1, pageSize: PAGE_SIZE });
    return request.request.params.toString();
  }

  async function open(url: string): Promise<HTMLElement> {
    await harness.navigateByUrl(url);
    harness.detectChanges();
    return harness.routeNativeElement as HTMLElement;
  }

  function texts(host: HTMLElement, selector: string): (string | undefined)[] {
    return Array.from(host.querySelectorAll(selector)).map((element) =>
      element.textContent?.trim(),
    );
  }

  it('shows the breadcrumbs, the name and the subcategories', async () => {
    const host = await open('/categories/c-phone');
    httpTesting.expectOne('/api/categories').flush(CATEGORIES);
    answerProducts();
    await settle();

    expect(host.querySelector('h1')?.textContent).toBe('手機與平板');
    expect(texts(host, 'nav[aria-label="麵包屑"] a')).toEqual(['首頁', '3C 家電']);
    expect(host.querySelector('[aria-current="page"]')?.textContent).toBe('手機與平板');
    expect(texts(host, 'nav[aria-label="子分類"] a')).toEqual(['平板電腦']);
    expect(TestBed.inject(Title).getTitle()).toBe('手機與平板 | Shoply');
  });

  it('has no list of subcategories for a category without any', async () => {
    const host = await open('/categories/c-tablet');
    httpTesting.expectOne('/api/categories').flush(CATEGORIES);
    answerProducts();
    await settle();

    expect(host.querySelector('nav[aria-label="子分類"]')).toBeNull();
  });

  it('asks for the products without waiting for the categories, as the URL says', async () => {
    await open('/categories/c-3c?sort=price-asc&page=2');

    expect(answerProducts()).toBe(`categoryId=c-3c&sort=price-asc&page=2&pageSize=${PAGE_SIZE}`);
    httpTesting.expectOne('/api/categories').flush(CATEGORIES);
    await settle();
  });

  it('keeps the category name as the title when only the page changes', async () => {
    await open('/categories/c-3c');
    httpTesting.expectOne('/api/categories').flush(CATEGORIES);
    answerProducts();
    await settle();

    await open('/categories/c-3c?page=2');
    expect(answerProducts()).toContain('page=2');
    await settle();

    expect(TestBed.inject(Title).getTitle()).toBe('3C 家電 | Shoply');
  });

  it('says so when there is no such category', async () => {
    const host = await open('/categories/c-nothing');
    httpTesting.expectOne('/api/categories').flush(CATEGORIES);
    answerProducts();
    await settle();

    expect(host.querySelector('h1')?.textContent?.trim()).toBe('找不到這個分類');
    expect(host.querySelector('app-product-list')).toBeNull();
    expect(TestBed.inject(Title).getTitle()).toBe('找不到分類 | Shoply');
  });

  it('retries both the categories and the products when both failed', async () => {
    const failure = { status: 500, statusText: 'Server Error' };
    const host = await open('/categories/c-3c');
    httpTesting.expectOne('/api/categories').flush(null, failure);
    httpTesting.expectOne((request) => request.url === '/api/products').flush(null, failure);
    await settle();

    expect(host.querySelectorAll('app-load-error')).toHaveLength(1);
    host.querySelector<HTMLButtonElement>('app-load-error button')?.click();
    harness.detectChanges();

    httpTesting.expectOne('/api/categories').flush(CATEGORIES);
    answerProducts();
    await settle();
    expect(host.querySelector('h1')?.textContent).toBe('3C 家電');
  });
});
