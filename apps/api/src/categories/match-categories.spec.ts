import { buildCategories } from '../seed/categories.seed.js';
import { matchCategoryIds } from './match-categories.js';

describe('matchCategoryIds', () => {
  const categories = buildCategories();

  it('finds a leaf category by part of its name', () => {
    expect(matchCategoryIds(categories, '鍋')).toEqual(['c-cookware']);
  });

  it('includes everything under a matching category, at any depth', () => {
    expect(matchCategoryIds(categories, '美妝')).toEqual([
      'c-beauty',
      'c-skincare',
      'c-cleanser',
      'c-serum',
      'c-makeup',
      'c-lipstick',
    ]);
  });

  it('lists a category once when both it and its parent match', () => {
    // 手機與平板 and, under it, 智慧型手機.
    expect(matchCategoryIds(categories, '手機')).toEqual(['c-phone', 'c-smartphone', 'c-tablet']);
  });

  it('ignores case', () => {
    expect(matchCategoryIds(categories, '3c')).toContain('c-3c');
  });

  it('finds nothing when no name contains the text', () => {
    expect(matchCategoryIds(categories, '降噪')).toEqual([]);
  });
});
