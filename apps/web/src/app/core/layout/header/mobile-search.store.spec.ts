import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

import { MobileSearchStore } from './mobile-search.store';

describe('MobileSearchStore', () => {
  let store: InstanceType<typeof MobileSearchStore>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [MobileSearchStore, provideRouter([{ path: '**', children: [] }])],
    });
    store = TestBed.inject(MobileSearchStore);
  });

  it('starts closed and toggles', () => {
    expect(store.isOpen()).toBe(false);

    store.toggle();
    expect(store.isOpen()).toBe(true);

    store.toggle();
    expect(store.isOpen()).toBe(false);
  });

  it('closes when a navigation starts', async () => {
    store.toggle();

    await TestBed.inject(Router).navigateByUrl('/categories/c-3c');

    expect(store.isOpen()).toBe(false);
  });
});
