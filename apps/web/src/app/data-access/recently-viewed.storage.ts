import { DOCUMENT, inject, Injectable } from '@angular/core';

/** Prefixed: everything on the same address shares one localStorage. Both languages do as well. */
export const RECENTLY_VIEWED_KEY = 'shoply.recently-viewed';

/**
 * Keeps the IDs of the viewed products in this browser. Every access is guarded: storage may be
 * blocked by the privacy settings or full, and the user may have changed what is in it. Without
 * it the list is just empty.
 */
@Injectable({
  providedIn: 'root',
})
export class RecentlyViewedStorage {
  private readonly window = inject(DOCUMENT).defaultView;

  read(): string[] {
    try {
      const value: unknown = JSON.parse(
        this.window?.localStorage.getItem(RECENTLY_VIEWED_KEY) ?? '[]',
      );
      return Array.isArray(value) ? value.filter((id) => typeof id === 'string') : [];
    } catch {
      return [];
    }
  }

  write(ids: string[]): void {
    try {
      this.window?.localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(ids));
    } catch {
      // Remembered until the page is closed, in RecentlyViewedStore.
    }
  }
}
