import { LOCALES } from '@shoply/shared-types';

import type { CategoryEntity } from './schemas/category.schema.js';

/**
 * IDs of the categories whose name matches in any language, plus everything under them: /美妝/
 * finds 美妝保養 and with it 洗面乳, 唇膏 and so on.
 */
export function matchCategoryIds(categories: CategoryEntity[], pattern: RegExp): string[] {
  const matched = new Set(
    categories
      .filter((category) => LOCALES.some((locale) => pattern.test(category.name[locale])))
      .map((category) => category._id),
  );

  return categories
    .filter(
      (category) =>
        matched.has(category._id) || category.ancestors.some((ancestor) => matched.has(ancestor)),
    )
    .map((category) => category._id);
}
