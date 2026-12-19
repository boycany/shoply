import { toProduct } from './product.mapper.js';
import type { LeanProduct } from './products.service.js';

function leanProduct(overrides: Partial<LeanProduct> = {}): LeanProduct {
  return {
    _id: 'p001',
    name: 'Nova X5 智慧型手機',
    brand: 'Nova',
    promoText: null,
    description: 'A product for tests.',
    images: ['https://example.com/p001-1.jpg'],
    categoryId: 'c-smartphone',
    price: 24900,
    originalPrice: null,
    tags: [{ type: 'coupon', label: '折價券' }],
    variants: [
      { sku: 'p001-blk-128', options: { color: '曜石黑', capacity: '128GB' }, stock: 12 },
      {
        sku: 'p001-blk-256',
        options: { color: '曜石黑', capacity: '256GB' },
        price: 27900,
        stock: 5,
      },
    ],
    rating: 4.6,
    reviewCount: 328,
    soldCount: 1520,
    createdAt: new Date('2026-11-20T10:00:00Z'),
    ...overrides,
  };
}

describe('toProduct', () => {
  it('exposes id and never the database _id', () => {
    const product = toProduct(leanProduct());

    expect(product.id).toBe('p001');
    expect(product).not.toHaveProperty('_id');
  });

  it('converts createdAt into an ISO string', () => {
    const product = toProduct(leanProduct());

    expect(product.createdAt).toBe('2026-11-20T10:00:00.000Z');
  });

  it('returns variant options as a plain object, not a Map', () => {
    const product = toProduct(leanProduct());

    expect(product.variants[0].options).not.toBeInstanceOf(Map);
    expect(product.variants[0].options).toEqual({ color: '曜石黑', capacity: '128GB' });
  });

  it('keeps a variant price only when the variant has one', () => {
    const product = toProduct(leanProduct());
    // What the client actually receives: undefined fields are dropped from JSON.
    const [withoutPrice, withPrice] = JSON.parse(JSON.stringify(product)).variants;

    expect(withoutPrice).not.toHaveProperty('price');
    expect(withPrice.price).toBe(27900);
  });
});
