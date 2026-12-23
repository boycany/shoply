import { ChangeDetectionStrategy, Component, computed, effect, inject, input } from '@angular/core';

import { ShoplyTitleStrategy } from '../../core/title/shoply-title-strategy';
import { toKeyword, toPageNumber, toSortOption } from './list-url';
import { ProductList } from './product-list';
import { ProductListStore, type ProductListQuery } from './product-list.store';

/** The products that match a keyword. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ProductList],
  providers: [ProductListStore],
  selector: 'app-search-page',
  template: `
    <main class="px-6 py-8 lg:px-20 lg:py-12">
      @if (q(); as keyword) {
        <h1 class="font-display text-h2 wrap-anywhere text-primary-dark lg:text-h1">
          「{{ keyword }}」的搜尋結果
        </h1>
        <app-product-list
          class="mt-8"
          relevanceLabel="相關性"
          emptyHeading="找不到符合的商品"
          emptyMessage="試試其他關鍵字，或減少幾個字再搜尋一次。"
        />
      } @else {
        <h1 class="font-display text-h2 text-primary-dark lg:text-h1">搜尋商品</h1>
        <p class="mt-4 text-body-md text-body">在上方的搜尋框輸入商品、品牌或分類的名稱。</p>
      }
    </main>
  `,
})
export class SearchPage {
  // All bound from the URL by withComponentInputBinding(): /search?q=&sort=&page=
  readonly q = input('', { transform: toKeyword });
  readonly sort = input('relevance', { transform: toSortOption });
  readonly page = input(1, { transform: toPageNumber });

  constructor() {
    const titleStrategy = inject(ShoplyTitleStrategy);

    inject(ProductListStore).connectQuery(
      computed((): ProductListQuery | null =>
        // Without a keyword the API would answer with every product.
        this.q() === '' ? null : { q: this.q(), sort: this.sort(), page: this.page() },
      ),
    );

    effect(() => {
      titleStrategy.setPageTitle(this.q() === '' ? '搜尋' : `搜尋：${this.q()}`);
    });
  }
}
