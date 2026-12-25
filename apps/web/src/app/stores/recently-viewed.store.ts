import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withProps, withState } from '@ngrx/signals';

import { RecentlyViewedStorage } from '../data-access/recently-viewed.storage';

/** More than the home page shows, in case some of them are no longer in the shop. */
export const MAX_RECENTLY_VIEWED = 8;

/** The IDs of the products looked at in this browser, the latest first. */
export const RecentlyViewedStore = signalStore(
  { providedIn: 'root' },
  withProps(() => ({ _storage: inject(RecentlyViewedStorage) })),
  withState(() => ({
    ids: inject(RecentlyViewedStorage).read(),
    /** How many the home page showed when it was last open; undefined before its first time. */
    shownOnHome: undefined as number | undefined,
  })),
  withMethods((store) => ({
    rememberShown(shownOnHome: number): void {
      patchState(store, { shownOnHome });
    },

    /** Puts a product first; one that is in the list already moves there. */
    add(id: string): void {
      // Read again first: another tab may have added products since. When storage does not work,
      // go on with what this tab knows.
      const stored = store._storage.read();
      const known = stored.length > 0 ? stored : store.ids();
      const ids = [id, ...known.filter((other) => other !== id)].slice(0, MAX_RECENTLY_VIEWED);
      patchState(store, { ids });
      store._storage.write(ids);
    },
  })),
);
