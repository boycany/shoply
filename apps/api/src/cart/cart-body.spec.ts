import { MAX_QUANTITY_PER_ADD } from '@shoply/shared-types';

import { parseAddCartItem, parseUpdateCartItem } from './cart-body.js';

describe('parseAddCartItem', () => {
  const body = { productId: 'p001', sku: 'p001-blk-128', quantity: 2 };

  it.each([1, MAX_QUANTITY_PER_ADD])('accepts a quantity of %i', (quantity) => {
    expect(parseAddCartItem({ ...body, quantity })).toEqual({ ...body, quantity });
  });

  it('leaves out fields it does not know, such as a price', () => {
    expect(parseAddCartItem({ ...body, price: 1 })).toEqual(body);
  });

  it.each([
    ['no body', undefined],
    ['a body that is not an object', 'p001'],
    ['no productId', { ...body, productId: undefined }],
    ['an empty sku', { ...body, sku: '' }],
    ['a MongoDB operator as sku', { ...body, sku: { $ne: null } }],
    ['quantity 0', { ...body, quantity: 0 }],
    ['a quantity above the limit', { ...body, quantity: MAX_QUANTITY_PER_ADD + 1 }],
    ['a fraction', { ...body, quantity: 1.5 }],
    ['a quantity as text', { ...body, quantity: '2' }],
  ])('rejects %s with VALIDATION_FAILED', (_case, invalidBody) => {
    expect(() => parseAddCartItem(invalidBody)).toThrow(
      expect.objectContaining({
        status: 400,
        response: expect.objectContaining({ code: 'VALIDATION_FAILED' }),
      }),
    );
  });
});

describe('parseUpdateCartItem', () => {
  it.each([1, MAX_QUANTITY_PER_ADD + 1])('accepts a quantity of %i', (quantity) => {
    expect(parseUpdateCartItem({ quantity })).toEqual({ quantity });
  });

  it.each([undefined, {}, { quantity: 0 }, { quantity: -1 }, { quantity: '3' }])(
    'rejects %j',
    (invalidBody) => {
      expect(() => parseUpdateCartItem(invalidBody)).toThrow(
        expect.objectContaining({ status: 400 }),
      );
    },
  );
});
