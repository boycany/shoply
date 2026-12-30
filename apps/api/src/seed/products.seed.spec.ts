import { existsSync } from 'node:fs';

import { buildCategories } from './categories.seed.js';
import { buildProducts, ProductSeed, VariantSeed } from './products.seed.js';
import { text } from './seed-text.js';

const CATEGORY_IDS = new Set(['c-test']);

function productSeed(overrides: Partial<ProductSeed> = {}): ProductSeed {
  return {
    id: 'p100',
    name: 'Test product',
    brand: 'Test',
    description: 'A product for tests.',
    highlights: [],
    categoryId: 'c-test',
    photo: 'test',
    price: 100,
    variants: [{ sku: 'p100-a', options: { color: text('黑色', 'Black') }, stock: 1 }],
    rating: 4,
    reviewCount: 1,
    soldCount: 1,
    createdAt: '2026-12-01T10:00:00Z',
    ...overrides,
  };
}

function variant(sku: string): VariantSeed {
  return { sku, options: { color: text('黑色', 'Black') }, stock: 1 };
}

describe('buildProducts', () => {
  describe('with the real seed data', () => {
    const realCategoryIds = new Set(buildCategories().map((category) => category._id));

    it('builds without throwing', () => {
      expect(() => buildProducts(realCategoryIds)).not.toThrow();
    });

    it('has products in every leaf category, enough for several pages in total', () => {
      const categories = buildCategories();
      const parentIds = new Set(categories.map((category) => category.parentId));
      const leafIds = categories.map((category) => category._id).filter((id) => !parentIds.has(id));
      const products = buildProducts(realCategoryIds);

      for (const leafId of leafIds) {
        const count = products.filter((product) => product.categoryId === leafId).length;
        expect(count, leafId).toBeGreaterThanOrEqual(5);
      }
      expect(products.length).toBeGreaterThanOrEqual(60);
    });

    it('shows photos that exist', () => {
      for (const { _id, images } of buildProducts(realCategoryIds)) {
        expect(images, _id).toHaveLength(1);
        expect(
          existsSync(new URL(`../../../web/public${images[0]}`, import.meta.url)),
          images[0],
        ).toBe(true);
      }
    });

    it('gives every product three highlights', () => {
      for (const product of buildProducts(realCategoryIds)) {
        expect(product.highlights, product._id).toHaveLength(3);
      }
    });

    it('prefixes every SKU with its product id', () => {
      for (const product of buildProducts(realCategoryIds)) {
        for (const { sku } of product.variants) {
          expect(sku.startsWith(`${product._id}-`), sku).toBe(true);
        }
      }
    });
  });

  describe('converting a seed into an entity', () => {
    const [product] = buildProducts(CATEGORY_IDS, [productSeed()]);

    it('renames id to _id', () => {
      expect(product._id).toBe('p100');
    });

    it('fills missing optional fields with null or an empty array', () => {
      expect(product.promoText).toBeNull();
      expect(product.originalPrice).toBeNull();
      expect(product.tags).toEqual([]);
    });

    it('converts variant options into a Map', () => {
      expect(product.variants[0].options).toBeInstanceOf(Map);
      expect(product.variants[0].options.get('color')).toEqual({ 'zh-Hant': '黑色', en: 'Black' });
    });

    it('converts createdAt into a Date', () => {
      expect(product.createdAt).toBeInstanceOf(Date);
      expect(product.createdAt.toISOString()).toBe('2026-12-01T10:00:00.000Z');
    });

    it('takes its photo from the frontend', () => {
      expect(product.images).toEqual(['/images/products/test.webp']);
    });
  });

  describe('rejecting invalid seeds', () => {
    it.each([
      ['name', { name: '測試商品' }],
      ['highlights', { highlights: ['好用'] }],
      ['options', { variants: [{ sku: 'p100-a', options: { color: '黑色' }, stock: 1 }] }],
    ])('throws when %s has no English translation', (_field, overrides) => {
      expect(() => buildProducts(CATEGORY_IDS, [productSeed(overrides)])).toThrow(
        /"p100" has Chinese text in English/,
      );
    });

    it('throws when the category does not exist', () => {
      const seeds = [productSeed({ categoryId: 'c-missing' })];

      expect(() => buildProducts(CATEGORY_IDS, seeds)).toThrow(/unknown category/);
    });

    it('throws when two products share an id', () => {
      const seeds = [
        productSeed({ id: 'p100', variants: [variant('p100-a')] }),
        productSeed({ id: 'p100', variants: [variant('p100-b')] }),
      ];

      expect(() => buildProducts(CATEGORY_IDS, seeds)).toThrow(/used more than once/);
    });

    it('throws when two products share a SKU', () => {
      const seeds = [
        productSeed({ id: 'p100', variants: [variant('dup')] }),
        productSeed({ id: 'p101', variants: [variant('dup')] }),
      ];

      expect(() => buildProducts(CATEGORY_IDS, seeds)).toThrow(/duplicate SKU/);
    });

    it('throws when one product repeats a SKU', () => {
      const seeds = [productSeed({ variants: [variant('p100-a'), variant('p100-a')] })];

      expect(() => buildProducts(CATEGORY_IDS, seeds)).toThrow(/duplicate SKU/);
    });

    it('throws when a product has no variants', () => {
      const seeds = [productSeed({ variants: [] })];

      expect(() => buildProducts(CATEGORY_IDS, seeds)).toThrow(/at least one variant/);
    });

    it.each([
      ['a variant is cheaper than the product', 90],
      ['every variant is more expensive than the product', 110],
    ])('throws when %s', (_reason, price) => {
      const seeds = [productSeed({ price: 100, variants: [{ ...variant('p100-a'), price }] })];

      expect(() => buildProducts(CATEGORY_IDS, seeds)).toThrow(/cheapest variant/);
    });

    it('throws when createdAt has no time zone', () => {
      const seeds = [productSeed({ createdAt: '2026-12-01T10:00:00' })];

      expect(() => buildProducts(CATEGORY_IDS, seeds)).toThrow(/invalid createdAt/);
    });

    it('throws when createdAt is not a valid date', () => {
      const seeds = [productSeed({ createdAt: '2026-13-45T10:00:00Z' })];

      expect(() => buildProducts(CATEGORY_IDS, seeds)).toThrow(/invalid createdAt/);
    });
  });
});
