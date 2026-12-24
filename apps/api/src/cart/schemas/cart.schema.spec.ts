import { model } from 'mongoose';

import { CartEntity, CartSchema } from './cart.schema.js';

describe('CartSchema', () => {
  const CartModel = model<CartEntity>('CartSchemaTest', CartSchema);

  const cart = {
    _id: '3f0c1f0e-8a53-4c1e-9d0b-0f6b7f3f6a11',
    items: [{ productId: 'p001', sku: 'p001-blk-128', quantity: 2, priceWhenAdded: 24900 }],
    updatedAt: new Date('2026-12-24T10:00:00Z'),
  };

  it('deletes a cart 14 days after its last change', () => {
    expect(CartSchema.indexes()).toContainEqual([
      { updatedAt: 1 },
      expect.objectContaining({ expireAfterSeconds: 14 * 24 * 60 * 60 }),
    ]);
  });

  it('accepts a cart with items', () => {
    expect(new CartModel(cart).validateSync()).toBeUndefined();
  });

  it('rejects an item without a quantity of at least one', () => {
    const items = [{ ...cart.items[0], quantity: 0 }];

    expect(new CartModel({ ...cart, items }).validateSync()?.errors).toHaveProperty([
      'items.0.quantity',
    ]);
  });

  it('needs updatedAt: MongoDB never deletes a document without it', () => {
    const withoutDate = { ...cart, updatedAt: undefined };

    expect(new CartModel(withoutDate).validateSync()?.errors).toHaveProperty('updatedAt');
  });
});
