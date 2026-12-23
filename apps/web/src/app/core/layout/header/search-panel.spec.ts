import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

import { SearchPanel } from './search-panel';
import { SearchPanelStore } from './search-panel.store';
import { SUGGESTED_KEYWORDS } from './suggested-keywords';

describe('SearchPanel', () => {
  let fixture: ComponentFixture<SearchPanel>;
  let host: HTMLElement;
  let panel: InstanceType<typeof SearchPanelStore>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      // In the app Header provides the store; here the test injector does.
      providers: [SearchPanelStore, provideRouter([{ path: '**', children: [] }])],
    });
    panel = TestBed.inject(SearchPanelStore);
    fixture = TestBed.createComponent(SearchPanel);
    host = fixture.nativeElement as HTMLElement;
    // Renders and runs the after-render hook that opens the dialog.
    TestBed.tick();
  });

  function dialog(): HTMLDialogElement {
    return host.querySelector('dialog') as HTMLDialogElement;
  }

  function open(): void {
    panel.open();
    TestBed.tick();
  }

  it('renders nothing inside the closed dialog', () => {
    expect(dialog().open).toBe(false);
    expect(host.querySelector('input')).toBeNull();
  });

  it('opens as a named dialog, with the search box to be focused first', () => {
    open();

    expect(dialog().open).toBe(true);
    expect(dialog().getAttribute('aria-label')).toBe('搜尋商品');
    // jsdom does not move focus; a browser gives it to the first focusable element.
    expect(dialog().querySelector('a, button, input')?.tagName).toBe('INPUT');
  });

  it('links each suggested keyword to its results', () => {
    open();

    const links = Array.from(host.querySelectorAll('li a'));
    expect(links.map((link) => link.textContent?.trim())).toEqual([...SUGGESTED_KEYWORDS]);
    expect(links[0].getAttribute('href')).toBe(
      `/search?q=${encodeURIComponent(SUGGESTED_KEYWORDS[0])}`,
    );
  });

  it('closes when a keyword is followed, even to the results already on the screen', async () => {
    await TestBed.inject(Router).navigate(['/search'], {
      queryParams: { q: SUGGESTED_KEYWORDS[0] },
    });
    open();

    host.querySelector<HTMLAnchorElement>('li a')?.click();
    TestBed.tick();

    expect(dialog().open).toBe(false);
  });

  it('closes from its close button', () => {
    open();

    host.querySelector<HTMLButtonElement>('button[aria-label="關閉搜尋"]')?.click();
    TestBed.tick();

    expect(panel.isOpen()).toBe(false);
    expect(dialog().open).toBe(false);
  });

  it('keeps the store in step when the browser closes the dialog, e.g. on Escape', () => {
    open();

    dialog().close();

    expect(panel.isOpen()).toBe(false);
  });

  it('closes on a click on the backdrop, but not inside the panel', () => {
    open();

    host.querySelector('h2')?.click();
    expect(panel.isOpen()).toBe(true);

    // A click on the backdrop reaches the dialog element itself.
    dialog().click();
    expect(panel.isOpen()).toBe(false);
  });
});
