import { NgOptimizedImage } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  untracked,
} from '@angular/core';

import { ShoplyTitleStrategy } from '../../core/title/shoply-title-strategy';
import { cartErrorMessage } from '../../shared/cart-error-message';
import { PricePipe } from '../../shared/pipes/price.pipe';
import { Badge } from '../../shared/ui/badge/badge';
import { Button } from '../../shared/ui/button/button';
import { LoadError } from '../../shared/ui/load-error/load-error';
import { NotFound } from '../../shared/ui/not-found/not-found';
import { QuantitySelect } from '../../shared/ui/quantity-select/quantity-select';
import { CartStore } from '../../stores/cart.store';
import { NotificationStore } from '../../stores/notification.store';
import { RecentlyViewedStore } from '../../stores/recently-viewed.store';
import { ProductDetailSkeleton } from './product-detail-skeleton';
import { ProductDetailStore } from './product-detail.store';
import { VariantSelector } from './variant-selector';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Badge,
    Button,
    LoadError,
    NgOptimizedImage,
    NotFound,
    PricePipe,
    ProductDetailSkeleton,
    QuantitySelect,
    VariantSelector,
  ],
  providers: [ProductDetailStore],
  selector: 'app-product-detail-page',
  templateUrl: './product-detail-page.html',
})
export class ProductDetailPage {
  /** Bound from the `:id` route parameter by withComponentInputBinding(). */
  readonly id = input.required<string>();

  protected readonly store = inject(ProductDetailStore);
  private readonly cart = inject(CartStore);
  private readonly notifications = inject(NotificationStore);
  private readonly recentlyViewed = inject(RecentlyViewedStore);
  private readonly titleStrategy = inject(ShoplyTitleStrategy);

  /** The chosen variant is on its way to the cart. Another variant can be added meanwhile. */
  protected readonly isAdding = computed(() => {
    const variant = this.store.selectedVariant();
    return !!variant && this.cart.isPending(variant.sku);
  });

  constructor() {
    this.store.connectProductId(this.id);

    // The browser tab title is a page concern, so it lives here rather than in the store.
    effect(() => {
      const product = this.store.product();
      if (product) {
        this.titleStrategy.setPageTitle(product.name);
      } else if (this.store.pageState() === 'notFound') {
        this.titleStrategy.setPageTitle($localize`:@@product.notFoundTitle:找不到商品`);
      }
      // While loading, and after a load error, the route title (商品 | Shoply) stays.
    });

    // Only a product that has loaded counts as viewed, so a mistyped address is not remembered.
    effect(() => {
      const product = this.store.product();
      if (product) {
        untracked(() => this.recentlyViewed.add(product.id));
      }
    });
  }

  protected async addToCart(): Promise<void> {
    const product = this.store.product();
    const variant = this.store.selectedVariant();
    // The button stays focusable while adding, so a second click arrives here.
    if (!product || !variant || this.isAdding()) {
      return;
    }

    try {
      await this.cart.addItem({
        productId: product.id,
        sku: variant.sku,
        quantity: this.store.quantity(),
      });
      this.notifications.show('info', $localize`:@@product.addedToCart:已加入購物車`);
    } catch (error) {
      this.notifications.show('error', cartErrorMessage(error));
    }
  }
}
