import { toProduct } from './product.mapper.js';
import type { LeanProduct } from './products.service.js';

const black = { 'zh-Hant': '曜石黑', en: 'Obsidian Black' };
const size = (value: string) => ({ 'zh-Hant': value, en: value });

function leanProduct(overrides: Partial<LeanProduct> = {}): LeanProduct {
  return {
    _id: 'p001',
    name: { 'zh-Hant': 'Nova X5 智慧型手機', en: 'Nova X5 Smartphone' },
    brand: 'Nova',
    promoText: { 'zh-Hant': '加贈保護殼', en: 'Free case' },
    description: { 'zh-Hant': '測試商品。', en: 'A product for tests.' },
    highlights: [{ 'zh-Hant': '全天候續航', en: 'All-day battery' }],
    images: ['https://example.com/p001-1.jpg'],
    categoryId: 'c-smartphone',
    price: 24900,
    originalPrice: null,
    tags: [{ type: 'coupon', label: { 'zh-Hant': '折價券', en: 'Coupon' } }],
    variants: [
      { sku: 'p001-blk-128', options: { color: black, capacity: size('128GB') }, stock: 12 },
      {
        sku: 'p001-blk-256',
        options: { color: black, capacity: size('256GB') },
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
    const product = toProduct(leanProduct(), 'zh-Hant');

    expect(product.id).toBe('p001');
    expect(product).not.toHaveProperty('_id');
  });

  it('converts createdAt into an ISO string', () => {
    const product = toProduct(leanProduct(), 'zh-Hant');

    expect(product.createdAt).toBe('2026-11-20T10:00:00.000Z');
  });

  it('returns variant options as a plain object, not a Map', () => {
    const product = toProduct(leanProduct(), 'zh-Hant');

    expect(product.variants[0].options).not.toBeInstanceOf(Map);
    expect(product.variants[0].options).toEqual({ color: '曜石黑', capacity: '128GB' });
  });

  it('keeps a variant price only when the variant has one', () => {
    const product = toProduct(leanProduct(), 'zh-Hant');
    // What the client actually receives: undefined fields are dropped from JSON.
    const [withoutPrice, withPrice] = JSON.parse(JSON.stringify(product)).variants;

    expect(withoutPrice).not.toHaveProperty('price');
    expect(withPrice.price).toBe(27900);
  });

  it.each([
    [
      'zh-Hant',
      {
        name: 'Nova X5 智慧型手機',
        promoText: '加贈保護殼',
        description: '測試商品。',
        highlights: ['全天候續航'],
        tags: [{ type: 'coupon', label: '折價券' }],
      },
      '曜石黑',
    ],
    [
      'en',
      {
        name: 'Nova X5 Smartphone',
        promoText: 'Free case',
        description: 'A product for tests.',
        highlights: ['All-day battery'],
        tags: [{ type: 'coupon', label: 'Coupon' }],
      },
      'Obsidian Black',
    ],
  ] as const)('returns all text in %s', (locale, expected, color) => {
    const product = toProduct(leanProduct(), locale);

    expect(product).toMatchObject(expected);
    expect(product.variants[0].options).toEqual({ color, capacity: '128GB' });
  });

  it('keeps a missing promo text as null', () => {
    expect(toProduct(leanProduct({ promoText: null }), 'en').promoText).toBeNull();
  });
});
