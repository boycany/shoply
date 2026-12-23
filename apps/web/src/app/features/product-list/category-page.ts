import { ChangeDetectionStrategy, Component, computed, effect, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import type { Category } from '@shoply/shared-types';

import { ShoplyTitleStrategy } from '../../core/title/shoply-title-strategy';
import { LoadError } from '../../shared/ui/load-error/load-error';
import { NotFound } from '../../shared/ui/not-found/not-found';
import { CategoriesStore } from '../../stores/categories.store';
import { toPageNumber, toSortOption } from './list-url';
import { ProductList } from './product-list';
import { ProductListStore, type ProductListQuery } from './product-list.store';

/** The products of a category and everything under it. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LoadError, NotFound, ProductList, RouterLink],
  providers: [ProductListStore],
  selector: 'app-category-page',
  templateUrl: './category-page.html',
})
export class CategoryPage {
  // All bound from the URL by withComponentInputBinding(): /categories/:id?sort=&page=
  readonly id = input.required<string>();
  readonly sort = input('relevance', { transform: toSortOption });
  readonly page = input(1, { transform: toPageNumber });

  protected readonly categories = inject(CategoriesStore);
  private readonly list = inject(ProductListStore);
  private readonly titleStrategy = inject(ShoplyTitleStrategy);

  /** undefined while the categories load, or when there is no such category. */
  protected readonly category = computed(() => this.categories.byId().get(this.id()));

  /** From the root category down to the parent of this one, for the breadcrumbs. */
  protected readonly ancestors = computed((): Category[] => {
    const byId = this.categories.byId();
    return (this.category()?.ancestors ?? []).flatMap((id) => byId.get(id) ?? []);
  });

  protected readonly subcategories = computed(() =>
    this.categories.categories().filter((category) => category.parentId === this.id()),
  );

  /** Only about the category; the list below the heading has its own states. */
  protected readonly pageState = computed(() => {
    const loadState = this.categories.loadState();
    return loadState === 'ready' && !this.category() ? 'notFound' : loadState;
  });

  constructor() {
    // Asks for the products right away, next to the categories rather than after them.
    this.list.connectQuery(
      computed((): ProductListQuery => ({
        categoryId: this.id(),
        sort: this.sort(),
        page: this.page(),
      })),
    );

    effect(() => {
      const category = this.category();
      if (category) {
        this.titleStrategy.setPageTitle(category.name);
      } else if (this.pageState() === 'notFound') {
        this.titleStrategy.setPageTitle($localize`:@@categories.notFoundTitle:找不到分類`);
      }
    });
  }

  /** The categories failed to load; the products may have failed with them. */
  protected retry(): void {
    this.categories.reload();
    if (this.list.listState() === 'error') {
      this.list.reload();
    }
  }
}
