import { SORT_OPTIONS } from '@shoply/shared-types';

import { buildProductSort } from './product-sort.js';

describe('buildProductSort', () => {
  it('orders by sales, by price in both directions, and by newest first', () => {
    expect(buildProductSort('relevance')).toMatchObject({ soldCount: -1 });
    expect(buildProductSort('price-asc')).toMatchObject({ price: 1 });
    expect(buildProductSort('price-desc')).toMatchObject({ price: -1 });
    expect(buildProductSort('newest')).toMatchObject({ createdAt: -1 });
  });

  it.each(SORT_OPTIONS)('ends "%s" with _id, so equal products keep their order', (sort) => {
    expect(Object.entries(buildProductSort(sort)).at(-1)).toEqual(['_id', 1]);
  });
});
