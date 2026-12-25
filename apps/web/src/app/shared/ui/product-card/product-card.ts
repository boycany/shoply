import { DecimalPipe, NgOptimizedImage, NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import type { Product } from '@shoply/shared-types';

import { PricePipe } from '../../pipes/price.pipe';
import { Badge } from '../badge/badge';
import { StarIcon } from '../icons/star-icon';

/**
 * One product in a list (Avion's "Product Card"), linking to its page. The whole card can be
 * clicked, but the link itself holds only the name, so screen readers hear a short link text.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  // Avion's hover state: the whole card grows by 2.7%.
  host: {
    class:
      'relative block motion-safe:transition-transform motion-safe:duration-200 motion-safe:hover:scale-[1.027]',
  },
  imports: [
    Badge,
    DecimalPipe,
    NgOptimizedImage,
    NgTemplateOutlet,
    PricePipe,
    RouterLink,
    StarIcon,
  ],
  selector: 'app-product-card',
  templateUrl: './product-card.html',
})
export class ProductCard {
  readonly product = input.required<Product>();
  /** Loads the image right away; for cards that are visible as soon as the page opens. */
  readonly priority = input(false);
  /** 3 when the list has a heading of its own below the <h1>. */
  readonly headingLevel = input<2 | 3>(2);

  /** The product price is always the lowest one, so "起" is right whenever a variant costs more. */
  protected readonly hasHigherPrices = computed(() => {
    const { price, variants } = this.product();
    return variants.some((variant) => (variant.price ?? price) > price);
  });

  /** The original price, when it is a discount on the price shown. */
  protected readonly originalPrice = computed(() => {
    const { price, originalPrice } = this.product();
    return originalPrice !== null && originalPrice > price ? originalPrice : null;
  });

  protected readonly isSoldOut = computed(() =>
    this.product().variants.every((variant) => variant.stock === 0),
  );
}
