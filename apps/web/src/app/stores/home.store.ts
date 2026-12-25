import { computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { signalStore, withComputed, withMethods, withProps } from '@ngrx/signals';

import { HomeApi } from '../data-access/home.api';

/** What the home page shows. */
export type HomeState = 'loading' | 'ready' | 'error';

/**
 * The sections of the home page. For the whole app rather than the page, so they are still there
 * when the user comes back: the page has its full height at once, and the back button can return
 * to where they were. Loaded when the home page is first opened, and once per visit to the site.
 */
export const HomeStore = signalStore(
  { providedIn: 'root' },
  withProps(() => {
    const homeApi = inject(HomeApi);
    return { _sectionsResource: rxResource({ stream: () => homeApi.getSections() }) };
  }),
  withComputed(({ _sectionsResource }) => ({
    sections: computed(() => (_sectionsResource.hasValue() ? _sectionsResource.value() : [])),
    homeState: computed((): HomeState => {
      if (_sectionsResource.hasValue()) {
        return 'ready';
      }
      // While reloading, the resource keeps the previous error, so isLoading must win over it.
      return _sectionsResource.isLoading() || !_sectionsResource.error() ? 'loading' : 'error';
    }),
  })),
  withMethods((store) => ({
    /** Loads the sections again after an error. */
    reload(): void {
      store._sectionsResource.reload();
    },
  })),
);
