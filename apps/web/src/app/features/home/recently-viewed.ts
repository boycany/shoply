import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';

import { ProductRow } from './product-row';
import { RecentlyViewedProductsStore } from './recently-viewed.store';

/**
 * The products the user looked at last. Nothing at all when there are none or they cannot be
 * loaded: the home page is complete without them, so an error message would only disturb.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ProductRow],
  providers: [RecentlyViewedProductsStore],
  selector: 'app-recently-viewed',
  template: `
    @if (store.products().length > 0) {
      <app-product-row [title]="title()" [products]="store.products()" />
    } @else if (skeletonCards().length > 0) {
      <!-- As high as the row, so the sections below stay where they are -->
      <div aria-hidden="true" class="px-6 py-12 motion-safe:animate-pulse lg:px-20 lg:py-20">
        <div class="h-7 w-32 bg-surface lg:h-11.25"></div>
        <div class="mt-6 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4 lg:mt-8 lg:gap-x-5">
          @for (card of skeletonCards(); track card) {
            <div>
              <div class="aspect-305/375 bg-surface"></div>
              <div class="mt-4 h-11.25 w-4/5 bg-surface lg:mt-6 lg:h-7"></div>
              <div class="mt-2 h-6 w-1/2 bg-surface lg:h-6.75"></div>
              <div class="mt-2 h-5.25 w-3/5 bg-surface"></div>
              <div class="mt-3 h-7.75 w-14 bg-surface"></div>
            </div>
          }
        </div>
      </div>
    }
  `,
})
export class RecentlyViewed {
  readonly title = input.required<string>();

  protected readonly store = inject(RecentlyViewedProductsStore);
  protected readonly skeletonCards = computed(() =>
    Array.from({ length: this.store.pendingCount() }, (_, index) => index),
  );
}
