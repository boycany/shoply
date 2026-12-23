import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { provideRouter, TitleStrategy } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { ShoplyTitleStrategy } from './shoply-title-strategy';

@Component({ changeDetection: ChangeDetectionStrategy.OnPush, template: '' })
class BlankPage {}

describe('ShoplyTitleStrategy', () => {
  let harness: RouterTestingHarness;
  let title: Title;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'with-title', title: '商品', component: BlankPage },
          { path: 'without-title', component: BlankPage },
        ]),
        // Same provider as app.config.ts.
        { provide: TitleStrategy, useExisting: ShoplyTitleStrategy },
      ],
    });
    harness = await RouterTestingHarness.create();
    title = TestBed.inject(Title);
  });

  it('adds the site name to the route title', async () => {
    await harness.navigateByUrl('/with-title');

    expect(title.getTitle()).toBe('商品 | Shoply');
  });

  it('shows only the site name when the route has no title', async () => {
    await harness.navigateByUrl('/without-title');

    expect(title.getTitle()).toBe('Shoply');
  });

  it('replaces the route title with a title set by the page', async () => {
    await harness.navigateByUrl('/with-title');

    TestBed.inject(ShoplyTitleStrategy).setPageTitle('Nova X5 智慧型手機');

    expect(title.getTitle()).toBe('Nova X5 智慧型手機 | Shoply');
  });

  it('keeps the title set by the page when only the query changes', async () => {
    await harness.navigateByUrl('/with-title');
    TestBed.inject(ShoplyTitleStrategy).setPageTitle('Nova X5 智慧型手機');

    await harness.navigateByUrl('/with-title?page=2');

    expect(title.getTitle()).toBe('Nova X5 智慧型手機 | Shoply');
  });

  it('forgets the title set by the page when going to another one', async () => {
    await harness.navigateByUrl('/with-title');
    TestBed.inject(ShoplyTitleStrategy).setPageTitle('Nova X5 智慧型手機');

    await harness.navigateByUrl('/without-title');
    expect(title.getTitle()).toBe('Shoply');

    await harness.navigateByUrl('/with-title');
    expect(title.getTitle()).toBe('商品 | Shoply');
  });

  it('is the same instance the router uses', () => {
    // useClass would create a second instance; pages must talk to the router's one.
    expect(TestBed.inject(TitleStrategy)).toBe(TestBed.inject(ShoplyTitleStrategy));
  });
});
