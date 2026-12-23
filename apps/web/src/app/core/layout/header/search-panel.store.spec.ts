import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

import { SearchPanelStore } from './search-panel.store';

describe('SearchPanelStore', () => {
  let store: InstanceType<typeof SearchPanelStore>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [SearchPanelStore, provideRouter([{ path: '**', children: [] }])],
    });
    store = TestBed.inject(SearchPanelStore);
  });

  it('starts closed, opens and closes', () => {
    expect(store.isOpen()).toBe(false);

    store.open();
    expect(store.isOpen()).toBe(true);

    store.close();
    expect(store.isOpen()).toBe(false);
  });

  it('closes when a navigation starts', async () => {
    store.open();

    await TestBed.inject(Router).navigateByUrl('/categories/c-3c');

    expect(store.isOpen()).toBe(false);
  });
});
