import { inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationStart, Router } from '@angular/router';
import { patchState, signalStore, withHooks, withMethods, withState } from '@ngrx/signals';
import { filter } from 'rxjs';

/**
 * Whether the search box of small screens is open. Provided by the Header component, which
 * handles focus; several things close it, so the rules live here (see AGENTS.md).
 */
export const MobileSearchStore = signalStore(
  withState({ isOpen: false }),
  withMethods((store) => ({
    toggle(): void {
      patchState(store, ({ isOpen }) => ({ isOpen: !isOpen }));
    },
    close(): void {
      patchState(store, { isOpen: false });
    },
  })),
  withHooks({
    onInit(store) {
      // Following any link closes it, like the category menus.
      inject(Router)
        .events.pipe(
          filter((event) => event instanceof NavigationStart),
          takeUntilDestroyed(),
        )
        .subscribe(() => store.close());
    },
  }),
);
