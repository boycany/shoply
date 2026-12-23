import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export type ButtonVariant = 'primary' | 'secondary' | 'white' | 'ghost' | 'opaque';
export type ButtonSize = 'medium' | 'small';

// Every class is written out in full: Tailwind finds classes by scanning this source text, so a
// class assembled from pieces (e.g. a shared "not-disabled:hover:" prefix) would never be built.
const BASE_CLASSES = [
  // inline-flex also lets the vertical padding size an <a>, which is inline by default.
  'inline-flex items-center justify-center text-body-md',
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
  'disabled:cursor-not-allowed disabled:opacity-50',
].join(' ');

// not-disabled:hover: rather than enabled:hover:, because :enabled never matches an <a>.
const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'bg-primary-dark text-white not-disabled:hover:bg-primary-darker',
  secondary: 'bg-surface text-primary-dark not-disabled:hover:bg-line',
  white: 'bg-white text-primary-dark not-disabled:hover:bg-surface',
  ghost: 'text-primary-dark not-disabled:hover:bg-line',
  opaque: 'bg-surface/15 text-white not-disabled:hover:bg-surface/30',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  medium: 'px-8 py-4',
  small: 'px-6 py-3',
};

/**
 * Avion's buttons. An attribute selector keeps the native <button> or <a>, with its semantics and
 * keyboard behaviour: a link goes somewhere, a button does something. The template is where to
 * add inner content later, such as an icon or a loading spinner.
 * The host classes merge with any classes written on the element, e.g. spacing.
 */
@Component({
  selector: 'button[appButton], a[appButton]',
  template: '<ng-content />',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'classes()',
  },
})
export class Button {
  readonly variant = input<ButtonVariant>('primary');
  readonly size = input<ButtonSize>('medium');

  protected readonly classes = computed(
    () => `${BASE_CLASSES} ${VARIANT_CLASSES[this.variant()]} ${SIZE_CLASSES[this.size()]}`,
  );
}
