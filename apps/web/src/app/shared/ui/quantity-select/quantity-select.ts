import { ChangeDetectionStrategy, Component, computed, input, model } from '@angular/core';

import { ChevronDownIcon } from '../icons/chevron-down-icon';

/**
 * A quantity dropdown built on the native <select>: keyboard, screen reader and mobile pickers
 * all work out of the box. Only the closed state is styled (like Avion's grey "Stepper"); the
 * open list keeps the browser's own look.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'inline-flex' },
  imports: [ChevronDownIcon],
  selector: 'app-quantity-select',
  templateUrl: './quantity-select.html',
})
export class QuantitySelect {
  /** May be above `max` (the stock went down): it is shown, but cannot be picked again. */
  readonly value = model.required<number>();
  /** Highest quantity offered; at least 1 is always listed. */
  readonly max = input.required<number>();
  readonly disabled = input(false);
  /** Accessible name of the dropdown; it should match the visible label next to it. */
  readonly label = input($localize`:@@product.quantity:數量`);

  protected readonly options = computed(() =>
    Array.from({ length: Math.max(1, this.max()) }, (_, index) => index + 1),
  );

  protected onChange(event: Event): void {
    this.value.set(Number((event.target as HTMLSelectElement).value));
  }
}
