import { ChangeDetectionStrategy, Component } from '@angular/core';

/**
 * Grey blocks in the shape of the product page, shown while the product loads. It uses the
 * page's grid and image ratio, so the image does not move when the product arrives (no layout
 * shift); the text blocks are close to the real line heights.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  selector: 'app-product-detail-skeleton',
  template: `
    <p class="sr-only" role="status" i18n="@@product.loading">商品載入中…</p>

    <!-- Pulses only for users who have not asked for reduced motion -->
    <div
      aria-hidden="true"
      class="motion-safe:animate-pulse lg:grid lg:grid-cols-2 lg:gap-16 lg:px-20 lg:py-12.5"
    >
      <div class="aspect-square bg-surface lg:aspect-607/661"></div>

      <div class="px-6 py-10 lg:px-0 lg:pt-8 lg:pb-0">
        <!-- Name (text-h1) and promo text -->
        <div class="h-12.5 w-3/4 bg-surface"></div>
        <div class="mt-2 h-5 w-1/3 bg-surface"></div>

        <!-- Price block, with the same lines above and below -->
        <div class="mt-6 border-y border-line py-5">
          <div class="h-8 w-40 bg-surface"></div>
        </div>

        <!-- One row of options -->
        <div class="mt-8 h-5 w-16 bg-surface"></div>
        <div class="mt-3 flex gap-3">
          <div class="h-10 w-24 bg-surface"></div>
          <div class="h-10 w-24 bg-surface"></div>
          <div class="h-10 w-24 bg-surface"></div>
        </div>

        <!-- Quantity -->
        <div class="mt-8 h-12 w-40 bg-surface"></div>

        <!-- Description -->
        <div class="mt-8 h-5.5 w-20 bg-surface"></div>
        <div class="mt-4 space-y-2">
          <div class="h-5 bg-surface"></div>
          <div class="h-5 bg-surface"></div>
          <div class="h-5 w-2/3 bg-surface"></div>
        </div>
      </div>
    </div>
  `,
})
export class ProductDetailSkeleton {}
