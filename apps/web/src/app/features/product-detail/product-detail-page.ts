import { NgOptimizedImage } from '@angular/common';
import { ChangeDetectionStrategy, Component, effect, inject, input } from '@angular/core';

import { ShoplyTitleStrategy } from '../../core/title/shoply-title-strategy';
import { PricePipe } from '../../shared/pipes/price.pipe';
import { Badge } from '../../shared/ui/badge/badge';
import { LoadError } from '../../shared/ui/load-error/load-error';
import { NotFound } from '../../shared/ui/not-found/not-found';
import { QuantitySelect } from '../../shared/ui/quantity-select/quantity-select';
import { ProductDetailSkeleton } from './product-detail-skeleton';
import { ProductDetailStore } from './product-detail.store';
import { VariantSelector } from './variant-selector';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Badge,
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
  private readonly titleStrategy = inject(ShoplyTitleStrategy);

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
  }
}
