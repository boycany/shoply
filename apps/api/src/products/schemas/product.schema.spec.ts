import { model } from 'mongoose';

import { SORT_OPTIONS } from '@shoply/shared-types';

import { buildCategories } from '../../seed/categories.seed.js';
import { buildProducts } from '../../seed/products.seed.js';
import { buildProductSort } from '../product-sort.js';
import { ProductEntity, ProductSchema } from './product.schema.js';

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

describe('ProductSchema translations', () => {
  const ProductModel = model<ProductEntity>('TranslationTest', ProductSchema);
  const [seeded] = buildProducts(new Set(buildCategories().map((category) => category._id)));

  it('accepts a product with every text in both languages', () => {
    expect(new ProductModel(seeded).validateSync()).toBeUndefined();
  });

  it('rejects a product with a language missing', () => {
    const product = new ProductModel({ ...seeded, name: { 'zh-Hant': '只有中文' } });

    expect(product.validateSync()?.errors).toHaveProperty(['name.en']);
  });
});
