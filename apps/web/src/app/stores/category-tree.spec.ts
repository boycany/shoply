import type { Category } from '@shoply/shared-types';

import { buildCategoryTree, type CategoryNode } from './category-tree';

/** A category with only the fields a test cares about; the rest get defaults. */
function category(id: string, parentId: string | null = null): Category {
  return { id, name: `name-${id}`, parentId, ancestors: [] };
}

/** IDs of a node list, to compare shapes without repeating whole objects. */
function ids(nodes: CategoryNode[]): string[] {
  return nodes.map((node) => node.id);
}

describe('buildCategoryTree', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns an empty tree for an empty list', () => {
    expect(buildCategoryTree([])).toEqual([]);
  });

  it('puts categories without a parent at the root, with no children', () => {
    const tree = buildCategoryTree([category('a'), category('b')]);

    expect(ids(tree)).toEqual(['a', 'b']);
    expect(tree.every((node) => node.children.length === 0)).toBe(true);
  });

  it('nests children and grandchildren under their parents', () => {
    const tree = buildCategoryTree([
      category('root'),
      category('child', 'root'),
      category('grandchild', 'child'),
    ]);

    expect(ids(tree)).toEqual(['root']);
    expect(ids(tree[0].children)).toEqual(['child']);
    expect(ids(tree[0].children[0].children)).toEqual(['grandchild']);
    expect(tree[0].children[0].children[0].children).toEqual([]);
  });

  it('keeps the input order at every level', () => {
    const tree = buildCategoryTree([
      category('b'),
      category('a'),
      category('b-2', 'b'),
      category('b-1', 'b'),
    ]);

    expect(ids(tree)).toEqual(['b', 'a']);
    expect(ids(tree[0].children)).toEqual(['b-2', 'b-1']);
  });

  it('builds the same tree when a child comes before its parent', () => {
    const tree = buildCategoryTree([
      category('grandchild', 'child'),
      category('child', 'root'),
      category('root'),
    ]);

    expect(ids(tree)).toEqual(['root']);
    expect(ids(tree[0].children)).toEqual(['child']);
    expect(ids(tree[0].children[0].children)).toEqual(['grandchild']);
  });

  it('skips a category whose parent is missing, together with its subtree', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    const tree = buildCategoryTree([
      category('root'),
      category('child', 'root'),
      category('orphan', 'missing'),
      category('orphan-child', 'orphan'),
    ]);

    expect(ids(tree)).toEqual(['root']);
    expect(ids(tree[0].children)).toEqual(['child']);
  });

  it('warns once about a missing parent, naming both IDs', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    buildCategoryTree([category('orphan', 'missing'), category('orphan-child', 'orphan')]);

    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('"orphan"'));
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('"missing"'));
  });

  it('does not modify its input and returns new objects', () => {
    const input = [category('root'), category('child', 'root')];
    const snapshot = structuredClone(input);

    const tree = buildCategoryTree(input);

    expect(input).toEqual(snapshot);
    expect(tree[0]).not.toBe(input[0]);
    expect(input[0]).not.toHaveProperty('children');
  });
});
