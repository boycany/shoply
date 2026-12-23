import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, RouterLink } from '@angular/router';

import { Button, type ButtonSize, type ButtonVariant } from './button';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Button, RouterLink],
  template: `
    <button appButton type="button" class="mt-6" [variant]="variant()" [size]="size()">
      Do it
    </button>
    <a appButton routerLink="/somewhere" variant="secondary" size="small">Go</a>
    <button appButton type="button" disabled>Off</button>
  `,
})
class Host {
  readonly variant = signal<ButtonVariant>('primary');
  readonly size = signal<ButtonSize>('medium');
}

describe('Button', () => {
  let fixture: ComponentFixture<Host>;
  let host: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    fixture = TestBed.createComponent(Host);
    host = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  });

  function button(): HTMLButtonElement {
    return host.querySelector('button') as HTMLButtonElement;
  }

  it('defaults to a medium primary button', () => {
    expect(button().classList).toContain('bg-primary-dark');
    expect(button().classList).toContain('px-8');
    expect(button().classList).toContain('text-body-md');
  });

  it('keeps the classes written on the element', () => {
    expect(button().classList).toContain('mt-6');
  });

  it('switches variant and size', () => {
    fixture.componentInstance.variant.set('opaque');
    fixture.componentInstance.size.set('small');
    fixture.detectChanges();

    expect(button().classList).toContain('bg-surface/15');
    expect(button().classList).not.toContain('bg-primary-dark');
    expect(button().classList).toContain('px-6');
    expect(button().classList).toContain('mt-6');
  });

  it('works on a link, which stays a link', () => {
    const link = host.querySelector('a');

    expect(link?.getAttribute('href')).toBe('/somewhere');
    expect(link?.classList).toContain('bg-surface');
    expect(link?.classList).toContain('px-6');
  });

  it('keeps the native disabled behaviour and adds its styling', () => {
    const disabled = host.querySelectorAll('button')[1];

    expect(disabled.disabled).toBe(true);
    expect(disabled.classList).toContain('disabled:opacity-50');
  });

  it('only changes colour on hover while not disabled', () => {
    expect(button().classList).toContain('not-disabled:hover:bg-primary-darker');
    expect(button().className).not.toMatch(/(^|\s)hover:/);
  });
});
