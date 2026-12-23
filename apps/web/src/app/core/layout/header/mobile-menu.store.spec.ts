import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

import { CategoriesStore } from '../../../stores/categories.store';
import type { CategoryNode } from '../../../stores/category-tree';
import { MobileMenuStore } from './mobile-menu.store';

function node(id: string, children: CategoryNode[] = []): CategoryNode {
  return { id, name: `name-${id}`, parentId: null, ancestors: [], children };
}

const TREE: CategoryNode[] = [
  node('c-a', [node('c-a-1', [node('c-a-1-1')]), node('c-a-2')]),
  node('c-b'),
];

describe('MobileMenuStore', () => {
  let store: InstanceType<typeof MobileMenuStore>;
  const tree = signal(TREE);

  beforeEach(() => {
    tree.set(TREE);
    TestBed.configureTestingModule({
      providers: [
        MobileMenuStore,
        provideRouter([{ path: '**', children: [] }]),
        // Loading is covered by the CategoriesStore tests; the menu only reads the tree.
        { provide: CategoriesStore, useValue: { tree } },
      ],
    });
    store = TestBed.inject(MobileMenuStore);
  });

  function ids(nodes: CategoryNode[]): string[] {
    return nodes.map((category) => category.id);
  }

  it('starts closed, listing the root categories', () => {
    expect(store.isOpen()).toBe(false);
    expect(store.current()).toBeUndefined();
    expect(ids(store.items())).toEqual(['c-a', 'c-b']);
  });

  it('drills into a category and back out, one level at a time', () => {
    store.open();

    store.drillInto('c-a');
    expect(store.current()?.id).toBe('c-a');
    expect(ids(store.items())).toEqual(['c-a-1', 'c-a-2']);

    store.drillInto('c-a-1');
    expect(ids(store.trail())).toEqual(['c-a', 'c-a-1']);
    expect(ids(store.items())).toEqual(['c-a-1-1']);

    store.back();
    expect(store.current()?.id).toBe('c-a');

    store.back();
    store.back();
    expect(store.current()).toBeUndefined();
  });

  it('ignores a category without children, or one not listed at this level', () => {
    store.open();

    store.drillInto('c-b');
    store.drillInto('c-a-1');

    expect(store.current()).toBeUndefined();
  });

  it('starts again from the top level every time it opens', () => {
    store.open();
    store.drillInto('c-a');
    store.close();

    store.open();

    expect(store.isOpen()).toBe(true);
    expect(store.current()).toBeUndefined();
  });

  it('falls back to the deepest level that still exists when the categories change', () => {
    store.open();
    store.drillInto('c-a');
    store.drillInto('c-a-1');

    tree.set([node('c-a', [node('c-a-2')])]);

    expect(ids(store.trail())).toEqual(['c-a']);
    expect(ids(store.items())).toEqual(['c-a-2']);
  });

  it('closes when a navigation starts', async () => {
    store.open();

    await TestBed.inject(Router).navigateByUrl('/categories/c-a-2');

    expect(store.isOpen()).toBe(false);
  });
});
