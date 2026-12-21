import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';

import { ProductDetailStore } from './product-detail.store';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [ProductDetailStore],
  selector: 'app-product-detail-page',
  templateUrl: './product-detail-page.html',
})
export class ProductDetailPage {
  /** Bound from the `:id` route parameter by withComponentInputBinding(). */
  readonly id = input.required<string>();

  protected readonly store = inject(ProductDetailStore);

  constructor() {
    this.store.connectProductId(this.id);
  }
}
