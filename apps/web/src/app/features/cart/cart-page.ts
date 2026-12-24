import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';

import { cartErrorMessage } from '../../shared/cart-error-message';
import { PricePipe } from '../../shared/pipes/price.pipe';
import { Button } from '../../shared/ui/button/button';
import { LoadError } from '../../shared/ui/load-error/load-error';
import { CartStore } from '../../stores/cart.store';
import { NotificationStore } from '../../stores/notification.store';
import { CartItemRow } from './cart-item-row';
import { CartSkeleton } from './cart-skeleton';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Button, CartItemRow, CartSkeleton, LoadError, PricePipe, RouterLink],
  selector: 'app-cart-page',
  templateUrl: './cart-page.html',
})
export class CartPage {
  protected readonly cart = inject(CartStore);
  private readonly notifications = inject(NotificationStore);
  private readonly heading = viewChild.required<ElementRef<HTMLElement>>('heading');

  protected readonly hasUnavailableItems = computed(() =>
    this.cart.items().some((item) => item.availability !== 'available'),
  );

  constructor() {
    // The cart was loaded when the site was opened; prices and stock may have changed since.
    this.cart.reload();
  }

  protected async updateQuantity(sku: string, quantity: number): Promise<void> {
    try {
      await this.cart.updateQuantity(sku, quantity);
    } catch (error) {
      this.notifications.show('error', cartErrorMessage(error));
    }
  }

  protected async removeItem(sku: string): Promise<void> {
    try {
      await this.cart.removeItem(sku);
      this.notifications.show('info', $localize`:@@cart.removed:已從購物車移除`);
      // The button that had the focus is gone with its row. Without scrolling: the user stays
      // where the item was.
      this.heading().nativeElement.focus({ preventScroll: true });
    } catch (error) {
      this.notifications.show('error', cartErrorMessage(error));
    }
  }

  protected checkout(): void {
    this.notifications.show('info', $localize`:@@cart.checkoutDemo:此系統為 DEMO 版，功能尚未開放`);
  }
}
