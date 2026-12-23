import type { QueryFilter } from 'mongoose';

import type { SearchTerm } from './product-search.js';
import type { ProductEntity } from './schemas/product.schema.js';

export interface ProductFilterOptions {
  /**
   * null when no category was asked for, and empty when the one asked for does not exist. The
   * two must not be mixed up: null matches every product, an empty list matches none.
   */
  categoryIds: string[] | null;
  /** The words of the keyword; empty when there is none. */
  terms: SearchTerm[];
}

/**
 * The MongoDB filter for a product list. Every word must match, but each may match a
 * different field: "Nova 耳機" finds a product by its brand and its category.
 */
export function buildProductFilter({
  categoryIds,
  terms,
}: ProductFilterOptions): QueryFilter<ProductEntity> {
  const filter: QueryFilter<ProductEntity> = {};
  if (categoryIds !== null) {
    filter.categoryId = { $in: categoryIds };
  }
  if (terms.length > 0) {
    // MongoDB rejects an empty $and, so it is only added when there are words.
    filter.$and = terms.map(({ pattern, categoryIds: matching }) => ({
      $or: [
        { 'name.zh-Hant': pattern },
        { brand: pattern },
        { categoryId: { $in: matching } },
        { 'description.zh-Hant': pattern },
      ],
    }));
  }
  return filter;
}
