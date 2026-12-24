import { NgOptimizedImage, NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  linkedSignal,
  output,
} from '@angular/core';
import { RouterLink } from '@angular/router';

import { MAX_QUANTITY_PER_ADD, type CartItem } from '@shoply/shared-types';

import { PricePipe } from '../../shared/pipes/price.pipe';
import { QuantitySelect } from '../../shared/ui/quantity-select/quantity-select';

/**
 * One item of the cart. It only reports what the user wants; the page changes the cart.
 * On an <li>, so the list keeps its native meaning.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'block border-b border-line py-6 transition-opacity',
    '[class.opacity-50]': 'pending()',
    '[attr.aria-busy]': 'pending() || null',
  },
  imports: [NgOptimizedImage, NgTemplateOutlet, PricePipe, QuantitySelect, RouterLink],
  selector: 'li[appCartItemRow]',
  templateUrl: './cart-item-row.html',
})
export class CartItemRow {
  readonly item = input.required<CartItem>();
  /** A change of this item is on its way. */
  readonly pending = input(false);

  /** Loads the image first, for a row that is visible right away. */
  readonly imagePriority = input(false);

  readonly quantityChange = output<number>();
  readonly remove = output();

  /**
   * The quantity in the dropdown. It keeps what the user picked while the change is on its way,
   * then goes back to the cart's: the same when it worked, the old one when it failed.
   */
  protected readonly quantity = linkedSignal<{ quantity: number; pending: boolean }, number>({
    source: () => ({ quantity: this.item().quantity, pending: this.pending() }),
    computation: (source, previous) =>
      source.pending && previous ? previous.value : source.quantity,
  });

  /**
   * Stays as it was at first: another item may become the first one after a removal, but by then
   * its image is loaded, and NgOptimizedImage reports a change of priority as an error.
   */
  protected readonly priority = linkedSignal<boolean, boolean>({
    source: this.imagePriority,
    computation: (priority, previous) => previous?.value ?? priority,
  });

  /** As many as one can add at once, or as there already are, but never more than the stock. */
  protected readonly maxQuantity = computed(() => {
    const item = this.item();
    return item.availability === 'discontinued'
      ? 0
      : Math.min(item.availableStock, Math.max(MAX_QUANTITY_PER_ADD, item.quantity));
  });

  /** e.g. "曜石黑 / 128GB"; empty for a product without options. */
  protected readonly optionText = computed(() => {
    const item = this.item();
    return item.availability === 'discontinued' ? '' : Object.values(item.options).join(' / ');
  });

  /** Tells the items apart for screen readers, two variants of one product included. */
  private readonly fullName = computed(() => {
    const item = this.item();
    return item.availability === 'discontinued'
      ? $localize`:@@cart.discontinuedName:已下架的商品`
      : [item.name, this.optionText()].filter(Boolean).join(' ');
  });
  protected readonly quantityLabel = computed(
    () => $localize`:@@cart.quantityOf:數量：${this.fullName()}:item:`,
  );
  protected readonly removeLabel = computed(
    () => $localize`:@@cart.removeItem:移除 ${this.fullName()}:item:`,
  );

  protected changeQuantity(quantity: number): void {
    this.quantity.set(quantity);
    this.quantityChange.emit(quantity);
  }

  protected requestRemove(): void {
    // The button stays focusable while pending, so a second click arrives here.
    if (!this.pending()) {
      this.remove.emit();
    }
  }
}
