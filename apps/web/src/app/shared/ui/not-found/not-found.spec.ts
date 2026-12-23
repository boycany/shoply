import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { NotFound } from './not-found';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NotFound],
  template: '<app-not-found heading="找不到這個商品" message="它可能已經下架了。" />',
})
class CustomHost {}

describe('NotFound', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  function render<T>(component: new () => T): HTMLElement {
    const fixture: ComponentFixture<T> = TestBed.createComponent(component);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('says the page was not found by default', () => {
    const host = render(NotFound);

    expect(host.querySelector('h1')?.textContent?.trim()).toBe('找不到這個頁面');
    expect(host.textContent).toContain('網址可能有誤');
  });

  it('shows a custom heading and message', () => {
    const host = render(CustomHost);

    expect(host.querySelector('h1')?.textContent?.trim()).toBe('找不到這個商品');
    expect(host.textContent).toContain('它可能已經下架了。');
  });

  it('links back to the home page', () => {
    const link = render(NotFound).querySelector('a');

    expect(link?.textContent?.trim()).toBe('回首頁');
    expect(link?.getAttribute('href')).toBe('/');
  });

  it('hides the oversized 404 from screen readers', () => {
    const big404 = render(NotFound).querySelector('[aria-hidden="true"]');

    expect(big404?.textContent?.replace(/\s/g, '')).toBe('404');
  });
});
