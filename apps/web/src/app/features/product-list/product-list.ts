import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import type { SortOption } from '@shoply/shared-types';

import { Button } from '../../shared/ui/button/button';
import { ChevronDownIcon } from '../../shared/ui/icons/chevron-down-icon';
import { LoadError } from '../../shared/ui/load-error/load-error';
import { Pagination } from '../../shared/ui/pagination/pagination';
import { BagPictogram } from '../../shared/ui/pictograms/bag-pictogram';
import { ProductCard } from '../../shared/ui/product-card/product-card';
import { PAGE_SIZE, ProductListStore } from './product-list.store';

/**
 * The part the category and the search page share: the number of products, the sort dropdown,
 * the cards and the pagination. Reads the ProductListStore that the page provides.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  imports: [
    BagPictogram,
    Button,
    ChevronDownIcon,
    DecimalPipe,
    LoadError,
    Pagination,
    ProductCard,
    RouterLink,
  ],
  selector: 'app-product-list',
  templateUrl: './product-list.html',
})
export class ProductList {
  /** The name of the default order: by sales in a category, by how well it matches in a search. */
  readonly relevanceLabel = input($localize`:@@productList.bestSelling:熱銷`);
  readonly emptyHeading = input($localize`:@@productList.emptyHeading:目前沒有商品`);
  readonly emptyMessage = input(
    $localize`:@@productList.emptyMessage:這裡還沒有商品，看看其他分類吧。`,
  );

  protected readonly store = inject(ProductListStore);
  private readonly router = inject(Router);

  protected readonly sortOptions = computed((): { value: SortOption; label: string }[] => [
    { value: 'relevance', label: this.relevanceLabel() },
    { value: 'newest', label: $localize`:@@productList.newest:最新上架` },
    { value: 'price-asc', label: $localize`:@@productList.priceAsc:價格低到高` },
    { value: 'price-desc', label: $localize`:@@productList.priceDesc:價格高到低` },
  ]);

  protected readonly skeletonCards = Array.from({ length: PAGE_SIZE }, (_, index) => index);

  /** The sort lives in the URL, and another sort starts again from the first page. */
  protected onSortChange(event: Event): void {
    const sort = (event.target as HTMLSelectElement).value;
    void this.router.navigate([], {
      queryParams: { sort: sort === 'relevance' ? null : sort, page: null },
      queryParamsHandling: 'merge',
    });
  }
}
