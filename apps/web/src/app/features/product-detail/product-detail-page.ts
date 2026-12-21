import { CurrencyPipe, NgOptimizedImage } from '@angular/common';
import { ChangeDetectionStrategy, Component, effect, inject, input } from '@angular/core';
import { Title } from '@angular/platform-browser';

import { Badge } from '../../shared/ui/badge/badge';
import { QuantitySelect } from '../../shared/ui/quantity-select/quantity-select';
import { ProductDetailStore } from './product-detail.store';
import { VariantSelector } from './variant-selector';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Badge, CurrencyPipe, NgOptimizedImage, QuantitySelect, VariantSelector],
  providers: [ProductDetailStore],
  selector: 'app-product-detail-page',
  templateUrl: './product-detail-page.html',
})
export class ProductDetailPage {
  /** Bound from the `:id` route parameter by withComponentInputBinding(). */
  readonly id = input.required<string>();

  protected readonly store = inject(ProductDetailStore);
  private readonly title = inject(Title);

  constructor() {
    this.store.connectProductId(this.id);

    // The browser tab title is a page concern, so it lives here rather than in the store.
    effect(() => {
      const product = this.store.product();
      if (product) {
        this.title.setTitle(`${product.name} | Shoply`);
      }
    });
  }
}
