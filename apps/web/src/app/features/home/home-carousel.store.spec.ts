import { TestBed } from '@angular/core/testing';

import { HomeCarouselStore, SETTLE_DELAY_MS } from './home-carousel.store';

describe('HomeCarouselStore', () => {
  let store: InstanceType<typeof HomeCarouselStore>;

  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({ providers: [HomeCarouselStore] });
    store = TestBed.inject(HomeCarouselStore);
  });

  afterEach(() => vi.useRealTimers());

  it('goes around at both ends', () => {
    store.step(-1, 3);
    expect(store.index()).toBe(2);

    store.step(1, 3);
    expect(store.index()).toBe(0);
  });

  it('follows a swipe once it has come to rest', () => {
    store.slideInView(1);
    vi.advanceTimersByTime(SETTLE_DELAY_MS - 1);
    expect(store.index()).toBe(0);

    vi.advanceTimersByTime(1);
    expect(store.index()).toBe(1);
  });

  it('ignores the slides that pass by on the way to another one', () => {
    store.goTo(2);
    store.slideInView(0);
    vi.advanceTimersByTime(SETTLE_DELAY_MS - 1);
    store.slideInView(1);
    vi.advanceTimersByTime(SETTLE_DELAY_MS - 1);
    store.slideInView(2);
    vi.advanceTimersByTime(SETTLE_DELAY_MS);

    expect(store.index()).toBe(2);
  });
});
