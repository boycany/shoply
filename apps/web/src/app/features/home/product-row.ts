import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import type { Product } from '@shoply/shared-types';

import { ProductCard } from '../../shared/ui/product-card/product-card';

/** A title with one row of products (Avion's "Listings"); two rows of two on small screens. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block px-6 py-12 lg:px-20 lg:py-20' },
  imports: [ProductCard],
  selector: 'app-product-row',
  template: `
    <h2 class="font-display text-h4 text-primary-dark lg:text-h2">{{ title() }}</h2>
    <ul
      role="list"
      class="mt-6 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4 lg:mt-8 lg:gap-x-5"
    >
      @for (product of products(); track product.id) {
        <li>
          <app-product-card [product]="product" [headingLevel]="3" [priority]="priority()" />
        </li>
      }
    </ul>
  `,
})
export class ProductRow {
  readonly title = input.required<string>();
  readonly products = input.required<Product[]>();
  /** Loads the images right away, for a row at the top of the page. */
  readonly priority = input(false);
}
