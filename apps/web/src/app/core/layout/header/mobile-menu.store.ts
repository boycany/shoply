import { computed, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationStart, Router } from '@angular/router';
import {
  patchState,
  signalStore,
  withComputed,
  withHooks,
  withMethods,
  withProps,
  withState,
} from '@ngrx/signals';
import { filter } from 'rxjs';

import { CategoriesStore } from '../../../stores/categories.store';
import type { CategoryNode } from '../../../stores/category-tree';

/**
 * State of the mobile category menu: whether the menu is open, and which categories the
 * user has drilled into. Provided by the Header component, so it lives and dies with it.
 * No DOM access here: the MobileCategoryMenu component handles the dialog and focus.
 */
export const MobileMenuStore = signalStore(
  withState({
    isOpen: false,
    /** IDs of the categories drilled into, from the top level down. */
    path: [] as string[],
  }),
  withProps(() => ({ _categories: inject(CategoriesStore) })),
  withComputed(({ path, _categories }) => ({
    /**
     * The categories drilled into, as nodes. Stops at an ID that is not found, e.g. after the
     * categories reload, so the menu falls back to the deepest level that still exists.
     */
    trail: computed(() => {
      const trail: CategoryNode[] = [];
      let level = _categories.tree();
      for (const id of path()) {
        const node = level.find((category) => category.id === id);
        if (!node) {
          break;
        }
        trail.push(node);
        level = node.children;
      }
      return trail;
    }),
  })),
  withComputed(({ trail, _categories }) => ({
    /** The category whose children are listed; undefined at the top level. */
    current: computed(() => trail().at(-1)),
    /** The categories listed at the current level. */
    items: computed(() => trail().at(-1)?.children ?? _categories.tree()),
  })),
  withMethods((store) => ({
    /** Always starts from the top level. */
    open(): void {
      patchState(store, { isOpen: true, path: [] });
    },
    close(): void {
      patchState(store, { isOpen: false });
    },
    /** Shows the children of a listed category. Ignored for a category without children. */
    drillInto(categoryId: string): void {
      const node = store.items().find((category) => category.id === categoryId);
      if (!node || node.children.length === 0) {
        return;
      }
      patchState(store, { path: [...store.trail().map((category) => category.id), categoryId] });
    },
    /** One level up; does nothing at the top level. */
    back(): void {
      patchState(store, {
        path: store
          .trail()
          .slice(0, -1)
          .map((category) => category.id),
      });
    },
  })),
  withHooks({
    onInit(store) {
      // A category link was followed: close as the navigation starts, like the mega menu.
      inject(Router)
        .events.pipe(
          filter((event) => event instanceof NavigationStart),
          takeUntilDestroyed(),
        )
        .subscribe(() => store.close());
    },
  }),
);
