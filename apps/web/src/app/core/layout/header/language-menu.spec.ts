import { LOCALE_ID } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

import { LanguageMenu } from './language-menu';

describe('LanguageMenu', () => {
  let fixture: ComponentFixture<LanguageMenu>;
  let host: HTMLElement;

  async function render(locale: string, url: string): Promise<void> {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: '**', children: [] }]),
        { provide: LOCALE_ID, useValue: locale },
      ],
    });
    fixture = TestBed.createComponent(LanguageMenu);
    host = fixture.nativeElement as HTMLElement;
    document.body.append(host);
    await navigate(url);
  }

  async function navigate(url: string): Promise<void> {
    await TestBed.inject(Router).navigateByUrl(url);
    await fixture.whenStable();
  }

  afterEach(() => host.remove());

  function button(): HTMLButtonElement {
    return host.querySelector('button') as HTMLButtonElement;
  }

  function link(): HTMLAnchorElement {
    return host.querySelector('a') as HTMLAnchorElement;
  }

  function isOpen(): boolean {
    const list = host.querySelector<HTMLElement>(`#${button().getAttribute('aria-controls')}`);
    expect(button().getAttribute('aria-expanded')).toBe(String(!list?.hidden));
    return !list?.hidden;
  }

  async function open(): Promise<void> {
    button().click();
    await fixture.whenStable();
  }

  it.each([
    ['zh-Hant', 'ZH'],
    ['en', 'EN'],
  ])('shows the current language on the button: %s as %s', async (locale, code) => {
    await render(locale, '/');

    // The words after the code are for screen readers only.
    expect(button().textContent?.trim()).toBe(`${code}，切換語言`);
  });

  it('is closed at first, and opens and closes with the button', async () => {
    await render('zh-Hant', '/');
    expect(isOpen()).toBe(false);

    await open();
    expect(isOpen()).toBe(true);

    button().click();
    await fixture.whenStable();
    expect(isOpen()).toBe(false);
  });

  it('lists both languages under a title, with only the other one as a link', async () => {
    await render('zh-Hant', '/');

    expect(host.querySelector('p')?.textContent).toBe('語言');
    expect([...host.querySelectorAll('li')].map((item) => item.textContent?.trim())).toEqual([
      '中文',
      '英文',
    ]);
    expect(host.querySelector('[aria-current]')?.textContent).toBe('中文');
    expect(host.querySelectorAll('a')).toHaveLength(1);
    expect(link().textContent).toBe('英文');
    expect(link().getAttribute('hreflang')).toBe('en');
  });

  it.each([
    ['zh-Hant', '/', '/en/'],
    ['zh-Hant', '/products/p001', '/en/products/p001'],
    ['en', '/products/p001', '/products/p001'],
    ['zh-Hant', '/search?q=Nova&sort=newest&page=2', '/en/search?q=Nova&sort=newest&page=2'],
  ])('links from %s %s to the same page: %s', async (locale, url, href) => {
    await render(locale, url);

    expect(link().getAttribute('href')).toBe(href);
  });

  it('follows navigation, and closes on the new page', async () => {
    await render('zh-Hant', '/');
    await open();

    await navigate('/products/p002');

    expect(link().getAttribute('href')).toBe('/en/products/p002');
    expect(isOpen()).toBe(false);
  });

  it('closes on Escape and returns focus to the button', async () => {
    await render('zh-Hant', '/');
    await open();
    link().focus();

    link().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await fixture.whenStable();

    expect(isOpen()).toBe(false);
    expect(document.activeElement).toBe(button());
  });

  it('closes when clicking outside, but not on its title', async () => {
    await render('zh-Hant', '/');
    await open();

    host.querySelector('p')?.click();
    await fixture.whenStable();
    expect(isOpen()).toBe(true);

    document.body.click();
    await fixture.whenStable();
    expect(isOpen()).toBe(false);
  });

  it('closes when focus leaves it, but not when it moves inside', async () => {
    await render('zh-Hant', '/');
    await open();

    button().dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: link() }));
    await fixture.whenStable();
    expect(isOpen()).toBe(true);

    link().dispatchEvent(
      new FocusEvent('focusout', { bubbles: true, relatedTarget: document.body }),
    );
    await fixture.whenStable();
    expect(isOpen()).toBe(false);
  });
});
