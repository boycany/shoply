import { CategoryEntity } from '../categories/schemas/category.schema.js';
import { text, toLocalizedText, type SeedText } from './seed-text.js';

export interface CategorySeed {
  id: string;
  name: SeedText;
  parentId: string | null;
}

const CATEGORY_SEEDS: CategorySeed[] = [
  { id: 'c-3c', name: text('3C 家電', 'Electronics'), parentId: null },
  { id: 'c-phone', name: text('手機與平板', 'Phones & Tablets'), parentId: 'c-3c' },
  { id: 'c-smartphone', name: text('智慧型手機', 'Smartphones'), parentId: 'c-phone' },
  { id: 'c-tablet', name: text('平板電腦', 'Tablets'), parentId: 'c-phone' },
  { id: 'c-av', name: text('影音設備', 'Audio'), parentId: 'c-3c' },
  { id: 'c-earphone', name: text('耳機', 'Headphones'), parentId: 'c-av' },
  { id: 'c-speaker', name: text('喇叭', 'Speakers'), parentId: 'c-av' },

  { id: 'c-beauty', name: text('美妝保養', 'Beauty'), parentId: null },
  { id: 'c-skincare', name: text('臉部保養', 'Skincare'), parentId: 'c-beauty' },
  { id: 'c-cleanser', name: text('洗面乳', 'Cleansers'), parentId: 'c-skincare' },
  { id: 'c-serum', name: text('精華液', 'Serums'), parentId: 'c-skincare' },
  { id: 'c-makeup', name: text('彩妝', 'Makeup'), parentId: 'c-beauty' },
  { id: 'c-lipstick', name: text('唇膏', 'Lipsticks'), parentId: 'c-makeup' },

  { id: 'c-home', name: text('居家生活', 'Home & Living'), parentId: null },
  { id: 'c-kitchen', name: text('廚房用品', 'Kitchen'), parentId: 'c-home' },
  { id: 'c-cookware', name: text('鍋具', 'Cookware'), parentId: 'c-kitchen' },
  { id: 'c-bedding', name: text('寢具', 'Bedding'), parentId: 'c-home' },
  { id: 'c-pillow', name: text('枕頭', 'Pillows'), parentId: 'c-bedding' },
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
    name: toLocalizedText(seed.name, `Category "${seed.id}"`),
    parentId: seed.parentId,
    ancestors: findAncestors(seed, seedsById),
  }));
}
