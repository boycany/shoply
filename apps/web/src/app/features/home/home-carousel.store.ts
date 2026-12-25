import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { debounceTime, pipe, tap } from 'rxjs';

/** How long nothing may have scrolled before the slide in view counts as the current one. */
export const SETTLE_DELAY_MS = 120;

/**
 * Which slide of the carousel is the current one. Two things change it: the buttons, at once, and
 * scrolling (a swipe), once it has come to rest. Provided by HomeCarousel, which does the scrolling.
 */
export const HomeCarouselStore = signalStore(
  withState({ index: 0 }),
  withMethods((store) => ({
    goTo(index: number): void {
      patchState(store, { index });
    },
    /** The next or previous slide (1 or -1); after the last one comes the first. */
    step(by: 1 | -1, count: number): void {
      patchState(store, ({ index }) => ({ index: (index + by + count) % count }));
    },
    /**
     * The slide in view while scrolling. Not taken over right away: on the way from the third
     * slide to the first, the second one passes by.
     */
    slideInView: rxMethod<number>(
      pipe(
        debounceTime(SETTLE_DELAY_MS),
        tap((index) => patchState(store, { index })),
      ),
    ),
  })),
);
