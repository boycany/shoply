import { inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationStart, Router } from '@angular/router';
import { patchState, signalStore, withHooks, withMethods, withState } from '@ngrx/signals';
import { filter } from 'rxjs';

/**
 * Whether the search panel is open. Provided by the Header component, whose magnifier button
 * opens it; SearchPanel handles the dialog. Several things close it, so the rules live here.
 */
export const SearchPanelStore = signalStore(
  withState({ isOpen: false }),
  withMethods((store) => ({
    open(): void {
      patchState(store, { isOpen: true });
    },
    close(): void {
      patchState(store, { isOpen: false });
    },
  })),
  withHooks({
    onInit(store) {
      // A search was submitted or a link followed: close, like the category menus.
      inject(Router)
        .events.pipe(
          filter((event) => event instanceof NavigationStart),
          takeUntilDestroyed(),
        )
        .subscribe(() => store.close());
    },
  }),
);
