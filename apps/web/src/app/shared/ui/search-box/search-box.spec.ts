import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

import { MAX_QUERY_LENGTH } from '@shoply/shared-types';

import { SearchBox } from './search-box';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SearchBox],
  template:
    '<app-search-box [autoFocus]="autoFocus()" (searched)="searches.set(searches() + 1)" />',
})
class Host {
  readonly autoFocus = signal(false);
  readonly searches = signal(0);
}

describe('SearchBox', () => {
  let fixture: ComponentFixture<Host>;
  let host: HTMLElement;
  let router: Router;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([{ path: '**', children: [] }])] });
    router = TestBed.inject(Router);
    fixture = TestBed.createComponent(Host);
    host = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  });

  function field(): HTMLInputElement {
    return host.querySelector('input') as HTMLInputElement;
  }

  /** Types like a user, then submits with the button. */
  async function search(text: string): Promise<void> {
    field().value = text;
    field().dispatchEvent(new Event('input'));
    host.querySelector<HTMLButtonElement>('button[type="submit"]')?.click();
    await fixture.whenStable();
  }

  it('is a search landmark with a named field', () => {
    expect(host.querySelector('form')?.getAttribute('role')).toBe('search');
    expect(field().getAttribute('aria-label')).toBe('搜尋商品');
    expect(field().maxLength).toBe(MAX_QUERY_LENGTH);
  });

  it('goes to the results of the trimmed keyword', async () => {
    await search('  Buds+ 耳機 ');

    expect(router.parseUrl(router.url).queryParams).toEqual({ q: 'Buds+ 耳機' });
    expect(router.url).toMatch(/^\/search\?/);
    expect(fixture.componentInstance.searches()).toBe(1);
  });

  it('leaves the sort and page of the previous search behind', async () => {
    await router.navigateByUrl('/search?q=耳機&sort=newest&page=2');

    await search('喇叭');

    expect(router.parseUrl(router.url).queryParams).toEqual({ q: '喇叭' });
  });

  it('does nothing for an empty keyword but put the cursor in the field', async () => {
    document.body.append(host);

    await search('   ');

    expect(router.url).toBe('/');
    expect(fixture.componentInstance.searches()).toBe(0);
    expect(document.activeElement).toBe(field());
    host.remove();
  });

  it('shows the keyword of the results on the screen, and follows the back button', async () => {
    await router.navigateByUrl('/search?q=耳機');
    fixture.detectChanges();
    expect(field().value).toBe('耳機');

    await router.navigateByUrl('/search?q=喇叭');
    fixture.detectChanges();
    expect(field().value).toBe('喇叭');

    await router.navigateByUrl('/categories/c-3c');
    fixture.detectChanges();
    expect(field().value).toBe('');
  });

  it('takes the focus when asked to', () => {
    const focused = TestBed.createComponent(Host);
    focused.componentInstance.autoFocus.set(true);
    document.body.append(focused.nativeElement as HTMLElement);
    focused.detectChanges();
    TestBed.tick();

    expect(document.activeElement).toBe(
      (focused.nativeElement as HTMLElement).querySelector('input'),
    );
    (focused.nativeElement as HTMLElement).remove();
  });
});
