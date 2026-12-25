import { TestBed } from '@angular/core/testing';

import { RECENTLY_VIEWED_KEY, RecentlyViewedStorage } from './recently-viewed.storage';

describe('RecentlyViewedStorage', () => {
  let storage: RecentlyViewedStorage;

  beforeEach(() => {
    localStorage.clear();
    storage = TestBed.inject(RecentlyViewedStorage);
  });

  afterEach(() => vi.restoreAllMocks());

  it('returns what it has written', () => {
    expect(storage.read()).toEqual([]);

    storage.write(['p002', 'p001']);

    expect(storage.read()).toEqual(['p002', 'p001']);
  });

  it.each([
    ['not json', []],
    ['{"a":1}', []],
    ['null', []],
    ['["p001",7,null]', ['p001']],
  ])('copes with %s', (stored, ids) => {
    localStorage.setItem(RECENTLY_VIEWED_KEY, stored);

    expect(storage.read()).toEqual(ids);
  });

  it('is empty, and throws nothing, when storage is blocked', () => {
    const blocked = () => {
      throw new DOMException('Blocked', 'SecurityError');
    };
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked);

    expect(() => storage.write(['p001'])).not.toThrow();
    expect(storage.read()).toEqual([]);
  });
});
