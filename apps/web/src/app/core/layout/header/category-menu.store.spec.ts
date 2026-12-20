import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

import { CategoryMenuStore, HOVER_DELAY_MS } from './category-menu.store';

describe('CategoryMenuStore', () => {
  let store: InstanceType<typeof CategoryMenuStore>;

  beforeEach(() => {
    // RxJS timer() runs on the browser timers, so fake timers let each test move time by hand.
    vi.useFakeTimers();

    TestBed.configureTestingModule({
      // In the app the Header provides this store; on its own it needs only the router.
      providers: [CategoryMenuStore, provideRouter([{ path: 'somewhere', children: [] }])],
    });
    store = TestBed.inject(CategoryMenuStore);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('starts with no panel expanded', () => {
    expect(store.expandedCategoryId()).toBeNull();
  });

  describe('hover', () => {
    it('expands only once the pointer has rested for the delay', () => {
      store.hover('a');

      vi.advanceTimersByTime(HOVER_DELAY_MS - 1);
      expect(store.expandedCategoryId()).toBeNull();

      vi.advanceTimersByTime(1);
      expect(store.expandedCategoryId()).toBe('a');
    });

    it('never expands when the pointer just passes through', () => {
      store.hover('a');
      vi.advanceTimersByTime(HOVER_DELAY_MS / 2);
      store.leave();

      vi.advanceTimersByTime(HOVER_DELAY_MS * 2);
      expect(store.expandedCategoryId()).toBeNull();
    });

    it('expands only the last category when moving quickly across several', () => {
      store.hover('a');
      vi.advanceTimersByTime(HOVER_DELAY_MS / 2);
      store.hover('b');

      vi.advanceTimersByTime(HOVER_DELAY_MS);
      expect(store.expandedCategoryId()).toBe('b');
    });

    it('switches at once when a panel is already expanded', () => {
      store.open('a');

      store.hover('b');
      expect(store.expandedCategoryId()).toBe('b');
    });
  });

  describe('leave', () => {
    it('closes only after the delay', () => {
      store.open('a');
      store.leave();

      vi.advanceTimersByTime(HOVER_DELAY_MS - 1);
      expect(store.expandedCategoryId()).toBe('a');

      vi.advanceTimersByTime(1);
      expect(store.expandedCategoryId()).toBeNull();
    });

    it('stays open when the pointer comes back in time', () => {
      store.open('a');
      store.leave();
      vi.advanceTimersByTime(HOVER_DELAY_MS / 2);
      store.keepOpen();

      vi.advanceTimersByTime(HOVER_DELAY_MS * 2);
      expect(store.expandedCategoryId()).toBe('a');
    });
  });

  describe('open (mouse click)', () => {
    it('expands at once', () => {
      store.open('a');
      expect(store.expandedCategoryId()).toBe('a');
    });

    it('does not close a panel that is already expanded', () => {
      store.hover('a');
      vi.advanceTimersByTime(HOVER_DELAY_MS);

      store.open('a');
      expect(store.expandedCategoryId()).toBe('a');
    });
  });

  it('toggle (keyboard) expands and then closes', () => {
    store.toggle('a');
    expect(store.expandedCategoryId()).toBe('a');

    store.toggle('a');
    expect(store.expandedCategoryId()).toBeNull();
  });

  it('close takes effect at once and cancels a pending hover', () => {
    store.hover('a');
    store.close();
    expect(store.expandedCategoryId()).toBeNull();

    vi.advanceTimersByTime(HOVER_DELAY_MS * 2);
    expect(store.expandedCategoryId()).toBeNull();
  });

  describe('animateOpen', () => {
    it('is true when a panel opens from the closed state', () => {
      store.open('a');
      expect(store.animateOpen()).toBe(true);
    });

    it('is false when switching to another root category', () => {
      store.open('a');

      store.hover('b');
      expect(store.expandedCategoryId()).toBe('b');
      expect(store.animateOpen()).toBe(false);
    });
  });

  it('closes when a navigation starts', async () => {
    store.open('a');

    await TestBed.inject(Router).navigateByUrl('/somewhere');
    expect(store.expandedCategoryId()).toBeNull();
  });
});
