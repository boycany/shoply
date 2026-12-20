import { inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationStart, Router } from '@angular/router';
import { patchState, signalStore, withHooks, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { filter, map, of, pipe, switchMap, tap, timer } from 'rxjs';

/** How long the pointer must rest before a panel opens, or be away before it closes. */
export const HOVER_DELAY_MS = 150;

/** Which panel should be expanded (`null` closes it), and after how long. */
interface MenuIntent {
  categoryId: string | null;
  delayMs: number;
}

/**
 * Open/close state of the header's category mega menu.
 * Provided by the Header component, so it lives and dies with it. No DOM access here:
 * the component handles DOM events and calls these methods.
 */
export const CategoryMenuStore = signalStore(
  withState({
    expandedCategoryId: null as string | null,
    /**
     * Whether the panel just opened from the closed state. Switching between root categories
     * replaces the panel without animation, so the panel never flashes empty in between.
     */
    animateOpen: false,
  }),
  withMethods((store) => ({
    /**
     * Every change goes through here. switchMap drops a pending delayed intent as soon as a
     * newer one arrives, so any action also cancels a hover that has not fired yet.
     */
    _schedule: rxMethod<MenuIntent>(
      pipe(
        switchMap(({ categoryId, delayMs }) =>
          // Immediate intents apply synchronously; timer(0) would still wait for the next task.
          delayMs === 0 ? of(categoryId) : timer(delayMs).pipe(map(() => categoryId)),
        ),
        tap((categoryId) => {
          const wasClosed = store.expandedCategoryId() === null;
          patchState(store, {
            expandedCategoryId: categoryId,
            animateOpen: wasClosed && categoryId !== null,
          });
        }),
      ),
    ),
  })),
  withMethods((store) => ({
    /** Pointer entered a root category: switch at once if a panel is already open. */
    hover(categoryId: string): void {
      const delayMs = store.expandedCategoryId() === null ? HOVER_DELAY_MS : 0;
      store._schedule({ categoryId, delayMs });
    },
    /** Pointer came back into the menu area: cancel a pending close, keep the current panel. */
    keepOpen(): void {
      store._schedule({ categoryId: store.expandedCategoryId(), delayMs: 0 });
    },
    /** Pointer left the menu area. */
    leave(): void {
      store._schedule({ categoryId: null, delayMs: HOVER_DELAY_MS });
    },
    /** Mouse click on a root category: only ever opens, so it never fights with hover. */
    open(categoryId: string): void {
      store._schedule({ categoryId, delayMs: 0 });
    },
    /** Keyboard activation of a root category. */
    toggle(categoryId: string): void {
      const next = store.expandedCategoryId() === categoryId ? null : categoryId;
      store._schedule({ categoryId: next, delayMs: 0 });
    },
    close(): void {
      store._schedule({ categoryId: null, delayMs: 0 });
    },
  })),
  withHooks({
    onInit(store) {
      // Close as soon as a navigation starts: NavigationEnd never comes when it fails.
      inject(Router)
        .events.pipe(
          filter((event) => event instanceof NavigationStart),
          takeUntilDestroyed(),
        )
        .subscribe(() => store.close());
    },
  }),
);
