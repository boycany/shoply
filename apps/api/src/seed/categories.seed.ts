import { CategoryEntity } from '../categories/schemas/category.schema.js';

export interface CategorySeed {
  id: string;
  name: string;
  parentId: string | null;
}

const CATEGORY_SEEDS: CategorySeed[] = [
  { id: 'c-3c', name: '3C 家電', parentId: null },
  { id: 'c-phone', name: '手機與平板', parentId: 'c-3c' },
  { id: 'c-smartphone', name: '智慧型手機', parentId: 'c-phone' },
  { id: 'c-tablet', name: '平板電腦', parentId: 'c-phone' },
  { id: 'c-av', name: '影音設備', parentId: 'c-3c' },
  { id: 'c-earphone', name: '耳機', parentId: 'c-av' },
  { id: 'c-speaker', name: '喇叭', parentId: 'c-av' },

  { id: 'c-beauty', name: '美妝保養', parentId: null },
  { id: 'c-skincare', name: '臉部保養', parentId: 'c-beauty' },
  { id: 'c-cleanser', name: '洗面乳', parentId: 'c-skincare' },
  { id: 'c-serum', name: '精華液', parentId: 'c-skincare' },
  { id: 'c-makeup', name: '彩妝', parentId: 'c-beauty' },
  { id: 'c-lipstick', name: '唇膏', parentId: 'c-makeup' },

  { id: 'c-home', name: '居家生活', parentId: null },
  { id: 'c-kitchen', name: '廚房用品', parentId: 'c-home' },
  { id: 'c-cookware', name: '鍋具', parentId: 'c-kitchen' },
  { id: 'c-bedding', name: '寢具', parentId: 'c-home' },
  { id: 'c-pillow', name: '枕頭', parentId: 'c-bedding' },
];

function findAncestors(seed: CategorySeed, seedsById: Map<string, CategorySeed>): string[] {
  const ancestors: string[] = [];
  let parentId = seed.parentId;

  const visited = new Set<string>([seed.id]);

  while (parentId !== null) {
    if (visited.has(parentId)) {
      throw new Error(`Category "${seed.id}" has a parent cycle at "${parentId}".`);
    }
    visited.add(parentId);

    const parent = seedsById.get(parentId);
    if (!parent) {
      throw new Error(`Category ${seed.id} has an unknown parent ${parentId}`);
    }

    ancestors.unshift(parent.id);
    parentId = parent.parentId;
  }
  return ancestors;
}

export function buildCategories(seeds: CategorySeed[] = CATEGORY_SEEDS): CategoryEntity[] {
  const seedsById = new Map(seeds.map((seed) => [seed.id, seed]));
  return seeds.map((seed) => ({
    _id: seed.id,
    name: seed.name,
    parentId: seed.parentId,
    ancestors: findAncestors(seed, seedsById),
  }));
}
