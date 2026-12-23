import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { provideRouter, TitleStrategy } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { routes } from './app.routes';
import { ShoplyTitleStrategy } from './core/title/shoply-title-strategy';
import { HomePage } from './features/home/home-page';
import { NotFoundPage } from './features/not-found/not-found-page';

describe('app routes', () => {
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        { provide: TitleStrategy, useExisting: ShoplyTitleStrategy },
      ],
    });
    harness = await RouterTestingHarness.create();
  });

  it('shows the home page at the root URL', async () => {
    await harness.navigateByUrl('/', HomePage);

    expect(TestBed.inject(Title).getTitle()).toBe('首頁 | Shoply');
  });

  it('shows the not found page for an unknown URL', async () => {
    await harness.navigateByUrl('/no-such-page', NotFoundPage);

    expect(TestBed.inject(Title).getTitle()).toBe('找不到頁面 | Shoply');
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent?.trim()).toBe(
      '找不到這個頁面',
    );
  });
});
