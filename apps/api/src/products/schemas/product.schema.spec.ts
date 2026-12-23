import { SORT_OPTIONS } from '@shoply/shared-types';

import { buildProductSort } from '../product-sort.js';
import { ProductSchema } from './product.schema.js';

type Fields = Record<string, unknown>;

/** The same fields with every direction turned around: how an index reads backwards. */
function reversed(fields: Fields): Fields {
  return Object.fromEntries(
    Object.entries(fields).map(([name, direction]) => [name, -Number(direction)]),
  );
}

describe('ProductSchema indexes', () => {
  // What follows categoryId in each index: the order the products of a category are kept in.
  // As text, because the order of the fields matters and toEqual ignores it.
  const sortsInIndex = ProductSchema.indexes()
    .map(([{ categoryId, ...rest }]) => ({ categoryId, rest }))
    .filter(({ categoryId }) => categoryId === 1)
    .flatMap(({ rest }) => [JSON.stringify(rest), JSON.stringify(reversed(rest))]);

  it.each(SORT_OPTIONS)('can sort a category by "%s" straight from an index', (sort) => {
    expect(sortsInIndex).toContain(JSON.stringify(buildProductSort(sort)));
  });
});
