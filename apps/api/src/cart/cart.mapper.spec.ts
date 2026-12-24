import type { ListedCartItem } from '@shoply/shared-types';

import type { LeanProduct } from '../products/products.service.js';
import { toCart } from './cart.mapper.js';
import type { CartItemEntity } from './schemas/cart.schema.js';

const same = (value: string) => ({ 'zh-Hant': value, en: value });

const phone: LeanProduct = {
  _id: 'p001',
  name: { 'zh-Hant': '手機', en: 'Phone' },
  brand: 'Nova',
  promoText: null,
  description: same('For tests.'),
  highlights: [],
  images: ['https://example.com/p001-1.jpg', 'https://example.com/p001-2.jpg'],
  categoryId: 'c-smartphone',
  price: 100,
  originalPrice: null,
  tags: [],
  variants: [
    { sku: 'p001-s', options: { capacity: same('128GB') }, stock: 5 },
    // A variant with a price of its own.
    { sku: 'p001-l', options: { capacity: same('256GB') }, price: 150, stock: 3 },
    { sku: 'p001-x', options: { capacity: same('512GB') }, stock: 0 },
  ],
  rating: 5,
  reviewCount: 1,
  soldCount: 1,
  createdAt: new Date('2026-12-01T00:00:00Z'),
};

function item(sku: string, quantity: number, priceWhenAdded = 100): CartItemEntity {
  return { productId: 'p001', sku, quantity, priceWhenAdded };
}

describe('toCart', () => {
  it('is empty for a visitor without a cart', () => {
    expect(toCart([], [], 'zh-Hant')).toEqual({ items: [], totalQuantity: 0, subtotal: 0 });
  });

  it('describes an item with the current data of its product', () => {
    expect(toCart([item('p001-l', 2, 150)], [phone], 'en').items).toEqual([
      {
        productId: 'p001',
        sku: 'p001-l',
        quantity: 2,
        availability: 'available',
        name: 'Phone',
        imageUrl: 'https://example.com/p001-1.jpg',
        options: { capacity: '256GB' },
        unitPrice: 150,
        priceWhenAdded: 150,
        priceChange: 'none',
        availableStock: 3,
      },
    ]);
  });

  it('answers in the language of the request', () => {
    const [cartItem] = toCart([item('p001-s', 1)], [phone], 'zh-Hant').items;

    expect((cartItem as ListedCartItem).name).toBe('手機');
  });

  it('adds up current prices, not the prices when the items were added', () => {
    const cart = toCart([item('p001-s', 2, 80), item('p001-l', 1, 999)], [phone], 'en');

    expect(cart.totalQuantity).toBe(3);
    expect(cart.subtotal).toBe(2 * 100 + 150);
  });

  it.each([
    [100, 'none'],
    [120, 'decreased'],
    [80, 'increased'],
  ])('compares the price with the one when added: %i is %s', (priceWhenAdded, priceChange) => {
    const cart = toCart([item('p001-s', 1, priceWhenAdded)], [phone], 'en');

    expect(cart.items[0]).toMatchObject({ unitPrice: 100, priceWhenAdded, priceChange });
  });

  it.each([
    ['p001-s', 5, 'available'],
    ['p001-s', 6, 'insufficient-stock'],
    ['p001-x', 1, 'out-of-stock'],
  ])('says whether %s can be bought %i times: %s', (sku, quantity, availability) => {
    expect(toCart([item(sku, quantity)], [phone], 'en').items[0].availability).toBe(availability);
  });

  it.each([
    ['the product is gone', []],
    ['only the variant is gone', [{ ...phone, variants: [] }]],
  ])('keeps a discontinued item, without a name or price, when %s', (_case, products) => {
    expect(toCart([item('p001-s', 2)], products, 'en').items).toEqual([
      { productId: 'p001', sku: 'p001-s', quantity: 2, availability: 'discontinued' },
    ]);
  });

  it('leaves items that cannot be bought out of the totals, but keeps them in the list', () => {
    const cart = toCart(
      [item('p001-s', 1), item('p001-l', 9), item('p001-x', 1), item('gone', 1)],
      [phone],
      'en',
    );

    expect(cart.items.map(({ sku }) => sku)).toEqual(['p001-s', 'p001-l', 'p001-x', 'gone']);
    expect(cart.totalQuantity).toBe(1);
    expect(cart.subtotal).toBe(100);
  });
});
