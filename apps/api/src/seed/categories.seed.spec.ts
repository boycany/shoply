import { buildCategories, CategorySeed } from './categories.seed.js';

describe('buildCategories', () => {
  describe('with the real seed data', () => {
    it('builds without throwing', () => {
      expect(() => buildCategories()).not.toThrow();
    });

    it("gives every category its parent's ancestors plus the parent itself", () => {
      const categories = buildCategories();
      const byId = new Map(categories.map((category) => [category._id, category]));

      for (const category of categories) {
        const expected =
          category.parentId === null
            ? []
            : [...(byId.get(category.parentId)?.ancestors ?? []), category.parentId];
        expect(category.ancestors, category._id).toEqual(expected);
      }
    });

    it('uses unique ids', () => {
      const ids = buildCategories().map((category) => category._id);
      expect(new Set(ids).size).toBe(ids.length);
    });
  });

  describe('with crafted seed data', () => {
    it('orders ancestors from the root down to the direct parent', () => {
      const seeds: CategorySeed[] = [
        { id: 'root', name: 'Root', parentId: null },
        { id: 'mid', name: 'Mid', parentId: 'root' },
        { id: 'leaf', name: 'Leaf', parentId: 'mid' },
      ];

      const leaf = buildCategories(seeds).find((category) => category._id === 'leaf');

      expect(leaf?.ancestors).toEqual(['root', 'mid']);
    });

    it('throws when a parent does not exist', () => {
      const seeds: CategorySeed[] = [{ id: 'orphan', name: 'Orphan', parentId: 'missing' }];

      expect(() => buildCategories(seeds)).toThrow(/unknown parent/);
    });

    it('throws when parents form a cycle', () => {
      const seeds: CategorySeed[] = [
        { id: 'a', name: 'A', parentId: 'b' },
        { id: 'b', name: 'B', parentId: 'a' },
      ];

      expect(() => buildCategories(seeds)).toThrow(/cycle/);
    });
  });
});
