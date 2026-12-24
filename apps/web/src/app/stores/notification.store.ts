import { computed } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { NEVER, pipe, switchMap, tap, timer } from 'rxjs';

/** Errors interrupt a screen reader and stay longer; the rest waits for a pause. */
export type NotificationKind = 'info' | 'error';

export interface Notification {
  /** Tells two notifications with the same text apart. */
  id: number;
  kind: NotificationKind;
  text: string;
}

/** How long a notification stays, in milliseconds. An error takes longer to read and act on. */
export const NOTIFICATION_DURATION: Record<NotificationKind, number> = {
  info: 5000,
  error: 8000,
};

/**
 * The one notification on the screen, e.g. "已加入購物車". A new one takes the place of the one
 * before. NotificationArea shows it; anything may call show().
 */
export const NotificationStore = signalStore(
  { providedIn: 'root' },
  withState({ current: null as Notification | null, _lastId: 0 }),
  withComputed(({ current }) => ({
    info: computed(() => (current()?.kind === 'info' ? current() : null)),
    error: computed(() => (current()?.kind === 'error' ? current() : null)),
  })),
  withMethods((store) => ({
    dismiss(): void {
      patchState(store, { current: null });
    },
  })),
  withMethods((store) => ({
    /** Starts the countdown again, or stops it (null); switchMap drops the one before. */
    _dismissAfter: rxMethod<number | null>(
      pipe(
        switchMap((duration) => (duration === null ? NEVER : timer(duration))),
        tap(() => store.dismiss()),
      ),
    ),
  })),
  withMethods((store) => ({
    show(kind: NotificationKind, text: string): void {
      const id = store._lastId() + 1;
      patchState(store, { current: { id, kind, text }, _lastId: id });
      store._dismissAfter(NOTIFICATION_DURATION[kind]);
    },
    /** While the pointer or the focus is on the notification, it does not go away (WCAG 2.2.1). */
    pause(): void {
      store._dismissAfter(null);
    },
    resume(): void {
      const current = store.current();
      if (current) {
        store._dismissAfter(NOTIFICATION_DURATION[current.kind]);
      }
    },
  })),
);
