import { Component, LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

import { LanguageLink } from './language-link';

@Component({ imports: [LanguageLink], template: '<a appLanguageLink></a>' })
class TestHost {}

describe('LanguageLink', () => {
  async function render(locale: string, url: string): Promise<HTMLAnchorElement> {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: '**', children: [] }]),
        { provide: LOCALE_ID, useValue: locale },
      ],
    });
    const fixture = TestBed.createComponent(TestHost);
    await TestBed.inject(Router).navigateByUrl(url);
    await fixture.whenStable();
    return (fixture.nativeElement as HTMLElement).querySelector('a') as HTMLAnchorElement;
  }

  it('links from Chinese to the same page in English', async () => {
    const link = await render('zh-Hant', '/products/p001');

    expect(link.getAttribute('href')).toBe('/en/products/p001');
    expect(link.textContent).toBe('English');
  });

  it('links from English to the same page in Chinese', async () => {
    const link = await render('en', '/products/p001');

    expect(link.getAttribute('href')).toBe('/products/p001');
    expect(link.textContent).toBe('繁體中文');
  });

  it('links to the home page of the other language', async () => {
    expect((await render('zh-Hant', '/')).getAttribute('href')).toBe('/en/');
  });

  it('keeps the keyword, sort and page', async () => {
    const link = await render('zh-Hant', '/search?q=Nova&sort=newest&page=2');

    expect(link.getAttribute('href')).toBe('/en/search?q=Nova&sort=newest&page=2');
  });

  it('says which language it leads to, so screen readers pronounce it correctly', async () => {
    const link = await render('zh-Hant', '/');

    expect(link.getAttribute('lang')).toBe('en');
    expect(link.getAttribute('hreflang')).toBe('en');
  });
});
