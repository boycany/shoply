import { TestBed } from '@angular/core/testing';

import { RecentlyViewedStorage } from '../data-access/recently-viewed.storage';
import { MAX_RECENTLY_VIEWED, RecentlyViewedStore } from './recently-viewed.store';

describe('RecentlyViewedStore', () => {
  let stored: string[];
  const storage = { read: vi.fn(), write: vi.fn() };

  function create(...ids: string[]): InstanceType<typeof RecentlyViewedStore> {
    stored = ids;
    storage.read.mockReset().mockImplementation(() => stored);
    storage.write.mockReset().mockImplementation((next: string[]) => (stored = next));
    TestBed.configureTestingModule({
      providers: [{ provide: RecentlyViewedStorage, useValue: storage }],
    });
    return TestBed.inject(RecentlyViewedStore);
  }

  it('starts with the products of the last visit', () => {
    expect(create('b', 'a').ids()).toEqual(['b', 'a']);
  });

  it('puts the latest product first, and saves the list', () => {
    const store = create('b', 'a');

    store.add('c');

    expect(store.ids()).toEqual(['c', 'b', 'a']);
    expect(stored).toEqual(['c', 'b', 'a']);
  });

  it('has a product only once', () => {
    const store = create('c', 'b', 'a');

    store.add('a');

    expect(store.ids()).toEqual(['a', 'c', 'b']);
  });

  it('forgets the oldest ones', () => {
    const store = create(...Array.from({ length: MAX_RECENTLY_VIEWED }, (_, i) => `p${i}`));

    store.add('new');

    expect(store.ids()).toHaveLength(MAX_RECENTLY_VIEWED);
    expect(store.ids()[0]).toBe('new');
    expect(store.ids()).not.toContain(`p${MAX_RECENTLY_VIEWED - 1}`);
  });

  it('keeps what another tab has added meanwhile', () => {
    const store = create('a');
    stored = ['b', 'a'];

    store.add('c');

    expect(store.ids()).toEqual(['c', 'b', 'a']);
  });

  it('still remembers in this tab when storage does not work', () => {
    const store = create();
    storage.write.mockImplementation(() => undefined);

    store.add('a');
    store.add('b');

    expect(store.ids()).toEqual(['b', 'a']);
  });

  it('remembers how many the home page showed', () => {
    const store = create('a');
    expect(store.shownOnHome()).toBeUndefined();

    store.rememberShown(1);

    expect(store.shownOnHome()).toBe(1);
  });
});
