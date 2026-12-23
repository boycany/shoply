import { computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { signalStore, withComputed, withMethods, withProps } from '@ngrx/signals';

import { CategoriesApi } from '../data-access/categories.api';
import { buildCategoryTree } from './category-tree';

/** What views built on the categories should show. */
export type CategoriesLoadState = 'loading' | 'ready' | 'error';

/**
 * Categories loaded once from the API, plus the views derived from them.
 * Members starting with `_` are private to the store.
 */
export const CategoriesStore = signalStore(
  { providedIn: 'root' },
  withProps(() => {
    const categoriesApi = inject(CategoriesApi);

    return {
      _categoriesResource: rxResource({
        stream: () => categoriesApi.getCategories(),
      }),
    };
  }),
  withComputed(({ _categoriesResource }) => ({
    /** Flat list; empty while loading or after an error. */
    categories: computed(() => (_categoriesResource.hasValue() ? _categoriesResource.value() : [])),
    isLoading: _categoriesResource.isLoading,
    error: _categoriesResource.error,
    /**
     * While reloading, the resource keeps the previous error, so isLoading must win over error
     * for a retry to show 'loading'. A reload after a success stays 'ready'.
     */
    loadState: computed((): CategoriesLoadState => {
      if (_categoriesResource.hasValue()) {
        return 'ready';
      }
      return _categoriesResource.isLoading() || !_categoriesResource.error() ? 'loading' : 'error';
    }),
  })),
  withComputed(({ categories }) => ({
    /** Root categories with nested children, for navigation. */
    tree: computed(() => buildCategoryTree(categories())),
    /** Lookup by category ID, e.g. to resolve `ancestors` into names. */
    byId: computed(() => new Map(categories().map((category) => [category.id, category]))),
  })),
  withMethods(({ _categoriesResource }) => ({
    reload(): void {
      _categoriesResource.reload();
    },
  })),
);
