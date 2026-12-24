import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Grey blocks in the shape of two cart items, shown while the cart loads. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  selector: 'app-cart-skeleton',
  template: `
    <p class="sr-only" role="status" i18n="@@cart.loading">購物車載入中…</p>

    <div aria-hidden="true" class="mt-4 border-t border-line motion-safe:animate-pulse lg:mt-20">
      @for (row of [1, 2]; track row) {
        <div class="grid grid-cols-[7rem_1fr] gap-x-5 border-b border-line py-6 lg:gap-x-8">
          <div class="aspect-4/5 bg-surface"></div>
          <div class="space-y-3">
            <div class="h-6 w-2/3 bg-surface"></div>
            <div class="h-5 w-1/3 bg-surface"></div>
            <div class="h-6 w-24 bg-surface"></div>
          </div>
        </div>
      }
    </div>
  `,
})
export class CartSkeleton {}
