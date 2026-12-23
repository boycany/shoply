import type { CategoryEntity } from './schemas/category.schema.js';

/**
 * IDs of the categories whose name contains the text (ignoring case), plus everything under
 * them: "美妝" finds 美妝保養 and with it 洗面乳, 唇膏 and so on.
 */
export function matchCategoryIds(categories: CategoryEntity[], text: string): string[] {
  const needle = text.toLowerCase();
  const matched = new Set(
    categories
      .filter((category) => category.name['zh-Hant'].toLowerCase().includes(needle))
      .map((category) => category._id),
  );

  return categories
    .filter(
      (category) =>
        matched.has(category._id) || category.ancestors.some((ancestor) => matched.has(ancestor)),
    )
    .map((category) => category._id);
}
