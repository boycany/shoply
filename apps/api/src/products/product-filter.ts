import type { QueryFilter } from 'mongoose';

import type { ProductEntity } from './schemas/product.schema.js';

/**
 * The MongoDB filter for a product list.
 *
 * `categoryIds` is null when no category was asked for, and empty when the one asked for does
 * not exist. The two must not be mixed up: null matches every product, an empty list matches none.
 */
export function buildProductFilter(categoryIds: string[] | null): QueryFilter<ProductEntity> {
  const filter: QueryFilter<ProductEntity> = {};
  if (categoryIds !== null) {
    filter.categoryId = { $in: categoryIds };
  }
  return filter;
}
