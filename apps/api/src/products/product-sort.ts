import type { SortOption } from '@shoply/shared-types';

/**
 * The $sort stage of each option. All of them end with _id: MongoDB does not promise an order
 * for equal values, so without it a product could show up on two pages, and another on none.
 *
 * `relevance` is best-selling first; with a keyword, ProductsService puts the score before it.
 */
const SORT_STAGES: Record<SortOption, Record<string, 1 | -1>> = {
  relevance: { soldCount: -1, _id: 1 },
  'price-asc': { price: 1, _id: 1 },
  'price-desc': { price: -1, _id: 1 },
  newest: { createdAt: -1, _id: 1 },
};

export function buildProductSort(sort: SortOption): Record<string, 1 | -1> {
  return SORT_STAGES[sort];
}
