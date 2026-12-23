import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LoadError } from './load-error';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LoadError],
  template: '<app-load-error [headingLevel]="level()" (retry)="retries.set(retries() + 1)" />',
})
class Host {
  readonly retries = signal(0);
  readonly level = signal<1 | 2>(1);
}

describe('LoadError', () => {
  let fixture: ComponentFixture<Host>;
  let host: HTMLElement;

  beforeEach(() => {
    fixture = TestBed.createComponent(Host);
    host = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  });

  it('explains that loading failed', () => {
    expect(host.querySelector('h1')?.textContent?.trim()).toBe('暫時無法載入');
    expect(host.textContent).toContain('請稍後再試一次');
  });

  it('can use an <h2>, for a page that has an <h1> already', () => {
    fixture.componentInstance.level.set(2);
    fixture.detectChanges();

    expect(host.querySelector('h1')).toBeNull();
    expect(host.querySelector('h2')?.textContent?.trim()).toBe('暫時無法載入');
  });

  it('is announced to screen readers when it appears', () => {
    expect(host.querySelector('app-load-error')?.getAttribute('role')).toBe('alert');
  });

  it('reports a click on the retry button', () => {
    const button = host.querySelector('button') as HTMLButtonElement;
    expect(button.textContent?.trim()).toBe('重試');

    button.click();

    expect(fixture.componentInstance.retries()).toBe(1);
  });

  it('hides the illustration from screen readers', () => {
    expect(host.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
  });
});
