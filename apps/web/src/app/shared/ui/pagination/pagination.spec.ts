import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { Pagination } from './pagination';

const page = signal(1);
const pageCount = signal(10);

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Pagination],
  template: '<app-pagination [page]="page()" [pageCount]="pageCount()" />',
})
class ListPage {
  protected readonly page = page;
  protected readonly pageCount = pageCount;
}

describe('Pagination', () => {
  let host: HTMLElement;

  /** Renders the pagination on a page with other parameters in its URL. */
  async function render(current: number, count: number): Promise<void> {
    page.set(current);
    pageCount.set(count);
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: 'list', component: ListPage }])],
    });
    const harness = await RouterTestingHarness.create('/list?sort=newest&page=9');
    host = harness.routeNativeElement as HTMLElement;
  }

  function link(label: string): HTMLAnchorElement | null {
    return host.querySelector(`a[aria-label="${label}"]`);
  }

  it('renders nothing when there is a single page', async () => {
    await render(1, 1);

    expect(host.querySelector('nav')).toBeNull();
  });

  it('lists the pages with gaps', async () => {
    await render(5, 10);

    const items = Array.from(host.querySelectorAll('li')).map((item) => item.textContent?.trim());
    // The first and last items are the arrows, which have no text.
    expect(items).toEqual(['', '1', '2', '…', '5', '…', '9', '10', '']);
  });

  it('marks the current page', async () => {
    await render(5, 10);

    const current = host.querySelectorAll('[aria-current="page"]');
    expect(current).toHaveLength(1);
    expect(current[0].textContent?.trim()).toBe('5');
  });

  it('links to a page, keeping the other parameters of the URL', async () => {
    await render(5, 10);

    expect(link('第 9 頁')?.getAttribute('href')).toBe('/list?sort=newest&page=9');
    expect(link('上一頁')?.getAttribute('href')).toBe('/list?sort=newest&page=4');
    expect(link('下一頁')?.getAttribute('href')).toBe('/list?sort=newest&page=6');
  });

  it('links to the first page without a page parameter', async () => {
    await render(2, 10);

    expect(link('第 1 頁')?.getAttribute('href')).toBe('/list?sort=newest');
    expect(link('上一頁')?.getAttribute('href')).toBe('/list?sort=newest');
  });

  it('has no previous link on the first page and no next link on the last', async () => {
    await render(1, 3);
    expect(link('上一頁')).toBeNull();
    expect(link('下一頁')).not.toBeNull();
  });

  it('has no next link on the last page', async () => {
    await render(3, 3);
    expect(link('下一頁')).toBeNull();
    expect(link('上一頁')).not.toBeNull();
  });
});
