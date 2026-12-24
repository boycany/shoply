import { TestBed } from '@angular/core/testing';

import { NOTIFICATION_DURATION, NotificationStore } from './notification.store';

describe('NotificationStore', () => {
  let store: InstanceType<typeof NotificationStore>;

  beforeEach(() => {
    vi.useFakeTimers();
    store = TestBed.inject(NotificationStore);
  });

  afterEach(() => vi.useRealTimers());

  it.each(['info', 'error'] as const)('shows an %s for its time, and not longer', (kind) => {
    store.show(kind, 'Text');
    vi.advanceTimersByTime(NOTIFICATION_DURATION[kind] - 1);
    expect(store[kind]()?.text).toBe('Text');

    vi.advanceTimersByTime(1);
    expect(store.current()).toBeNull();
  });

  it('gives a new notification its full time, even with the same text', () => {
    store.show('info', 'Text');
    const first = store.current();
    vi.advanceTimersByTime(NOTIFICATION_DURATION.info - 1);

    store.show('info', 'Text');
    vi.advanceTimersByTime(NOTIFICATION_DURATION.info - 1);

    expect(store.current()?.text).toBe('Text');
    expect(store.current()?.id).not.toBe(first?.id);
  });

  it('stays while paused, and for its full time afterwards', () => {
    store.show('info', 'Text');
    store.pause();
    vi.advanceTimersByTime(NOTIFICATION_DURATION.info * 10);
    expect(store.current()).not.toBeNull();

    store.resume();
    vi.advanceTimersByTime(NOTIFICATION_DURATION.info - 1);
    expect(store.current()).not.toBeNull();
    vi.advanceTimersByTime(1);
    expect(store.current()).toBeNull();
  });

  it('can be dismissed early', () => {
    store.show('error', 'Text');
    store.dismiss();

    expect(store.error()).toBeNull();
  });
});
