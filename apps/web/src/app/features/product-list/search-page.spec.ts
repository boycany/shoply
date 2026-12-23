import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { provideRouter, TitleStrategy, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { ShoplyTitleStrategy } from '../../core/title/shoply-title-strategy';
import { PAGE_SIZE } from './product-list.store';
import { SearchPage } from './search-page';

/** The page with the real router and store; only the HTTP answers are made up. */
describe('SearchPage', () => {
  let harness: RouterTestingHarness;
  let httpTesting: HttpTestingController;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(
          [{ path: 'search', title: '搜尋', component: SearchPage }],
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

  async function open(url: string): Promise<HTMLElement> {
    await harness.navigateByUrl(url);
    harness.detectChanges();
    return harness.routeNativeElement as HTMLElement;
  }

  /** Answers the pending request with no products, returning what was asked for. */
  async function answerWithNothing(): Promise<string> {
    const request = httpTesting.expectOne((candidate) => candidate.url === '/api/products');
    request.flush({ items: [], total: 0, page: 1, pageSize: PAGE_SIZE });
    await TestBed.inject(ApplicationRef).whenStable();
    harness.detectChanges();
    return request.request.params.toString();
  }

  it('searches for the keyword in the URL, and names it in the heading and the title', async () => {
    const host = await open('/search?q=Buds%2B&sort=newest&page=2');

    expect(await answerWithNothing()).toBe(`q=Buds%2B&sort=newest&page=2&pageSize=${PAGE_SIZE}`);
    expect(host.querySelector('h1')?.textContent?.trim()).toBe('「Buds+」的搜尋結果');
    expect(TestBed.inject(Title).getTitle()).toBe('搜尋：Buds+ | Shoply');
  });

  it('suggests another keyword when nothing matches', async () => {
    const host = await open('/search?q=不存在');
    await answerWithNothing();

    expect(host.querySelector('h2')?.textContent?.trim()).toBe('找不到符合的商品');
    expect(host.textContent).toContain('試試其他關鍵字');
  });

  it('searches again, with a new title, when the keyword changes', async () => {
    await open('/search?q=耳機');
    await answerWithNothing();

    const host = await open('/search?q=喇叭');
    await answerWithNothing();

    expect(host.querySelector('h1')?.textContent).toContain('喇叭');
    expect(TestBed.inject(Title).getTitle()).toBe('搜尋：喇叭 | Shoply');
  });

  it('asks for a keyword instead of listing every product', async () => {
    const host = await open('/search?q=%20');

    // httpTesting.verify() in afterEach fails the test if a request was sent.
    expect(host.querySelector('h1')?.textContent?.trim()).toBe('搜尋商品');
    expect(host.querySelector('app-product-list')).toBeNull();
    expect(TestBed.inject(Title).getTitle()).toBe('搜尋 | Shoply');
  });
});
