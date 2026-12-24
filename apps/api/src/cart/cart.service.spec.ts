import { getModelToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';

import { ProductsService } from '../products/products.service.js';
import { CartService } from './cart.service.js';
import { CartEntity } from './schemas/cart.schema.js';

const EMPTY_CART = { items: [], totalQuantity: 0, subtotal: 0 };

describe('CartService', () => {
  let service: CartService;
  const model = { findById: vi.fn(), create: vi.fn(), findOneAndUpdate: vi.fn() };
  const products = { findById: vi.fn(), findByIds: vi.fn() };

  /** What a Mongoose query looks like to the service. */
  const query = (result: unknown) => ({ lean: () => ({ exec: () => Promise.resolve(result) }) });

  beforeEach(async () => {
    vi.resetAllMocks();
    products.findByIds.mockResolvedValue([]);
    const module = await Test.createTestingModule({
      providers: [
        CartService,
        { provide: getModelToken(CartEntity.name), useValue: model },
        { provide: ProductsService, useValue: products },
      ],
    }).compile();
    service = module.get(CartService);
  });

  describe('getCart', () => {
    it('is empty for a visitor without a cookie, without asking the database', async () => {
      await expect(service.getCart(undefined, 'en')).resolves.toEqual(EMPTY_CART);

      expect(model.findById).not.toHaveBeenCalled();
      expect(products.findByIds).not.toHaveBeenCalled();
    });

    it('is empty when the cart has expired', async () => {
      model.findById.mockReturnValue(query(null));

      await expect(service.getCart('cart-1', 'en')).resolves.toEqual(EMPTY_CART);
      expect(model.findById).toHaveBeenCalledWith('cart-1');
    });

    it('reads each product once, even with several of its variants in the cart', async () => {
      const item = { quantity: 1, priceWhenAdded: 100 };
      model.findById.mockReturnValue(
        query({
          items: [
            { ...item, productId: 'p001', sku: 'p001-s' },
            { ...item, productId: 'p001', sku: 'p001-l' },
            { ...item, productId: 'p002', sku: 'p002-s' },
          ],
        }),
      );

      const cart = await service.getCart('cart-1', 'en');

      expect(products.findByIds).toHaveBeenCalledExactlyOnceWith(['p001', 'p002']);
      expect(cart.items).toHaveLength(3);
    });
  });

  describe('addItem', () => {
    const request = { productId: 'p001', sku: 'p001-s', quantity: 2 };
    const added = { ...request, priceWhenAdded: 100 };
    const cartWith = (quantity: number) => ({
      _id: 'cart-1',
      items: [{ ...added, quantity }],
      updatedAt: new Date(),
    });

    beforeEach(() => {
      products.findById.mockResolvedValue({
        price: 100,
        variants: [
          { sku: 'p001-s', stock: 5 },
          { sku: 'p001-l', stock: 5, price: 150 },
        ],
      });
    });

    it('creates a cart for a visitor without one, and answers with its new ID', async () => {
      const change = await service.addItem(undefined, request, 'en');

      expect(change.cartId).toMatch(/^[0-9a-f-]{36}$/);
      expect(model.create).toHaveBeenCalledExactlyOnceWith({
        _id: change.cartId,
        items: [added],
        updatedAt: expect.any(Date),
      });
    });

    it('does not reuse the ID of an expired cart', async () => {
      model.findById.mockReturnValue(query(null));

      const { cartId } = await service.addItem('cart-1', request, 'en');

      expect(cartId).not.toBe('cart-1');
    });

    it('stores the price of the variant when it has one of its own', async () => {
      await service.addItem(undefined, { ...request, sku: 'p001-l' }, 'en');

      expect(model.create.mock.calls[0][0].items[0].priceWhenAdded).toBe(150);
    });

    it('appends an item that is not in the cart yet, unless it has appeared meanwhile', async () => {
      model.findById.mockReturnValue(query({ _id: 'cart-1', items: [] }));
      model.findOneAndUpdate.mockReturnValue(query(cartWith(2)));

      await service.addItem('cart-1', request, 'en');

      expect(model.findOneAndUpdate).toHaveBeenCalledExactlyOnceWith(
        { _id: 'cart-1', 'items.sku': { $ne: 'p001-s' } },
        { $push: { items: added }, $set: { updatedAt: expect.any(Date) } },
        { returnDocument: 'after' },
      );
    });

    it('increases an item already in the cart, only while the stock allows it', async () => {
      model.findById.mockReturnValue(query(cartWith(3)));
      model.findOneAndUpdate.mockReturnValue(query(cartWith(5)));

      await service.addItem('cart-1', request, 'en');

      expect(model.findOneAndUpdate).toHaveBeenCalledExactlyOnceWith(
        { _id: 'cart-1', items: { $elemMatch: { sku: 'p001-s', quantity: { $lte: 3 } } } },
        {
          $inc: { 'items.$.quantity': 2 },
          $set: { 'items.$.priceWhenAdded': 100, updatedAt: expect.any(Date) },
        },
        { returnDocument: 'after' },
      );
    });

    it('refuses more than the stock, counting what is in the cart already', async () => {
      model.findById.mockReturnValue(query(cartWith(4)));

      await expect(service.addItem('cart-1', request, 'en')).rejects.toMatchObject({
        status: 409,
        response: {
          code: 'INSUFFICIENT_STOCK',
          details: { sku: 'p001-s', availableStock: 5, quantityInCart: 4 },
        },
      });
      expect(model.findOneAndUpdate).not.toHaveBeenCalled();
    });

    it.each([
      ['product', null],
      ['SKU', { price: 100, variants: [] }],
    ])('answers 404 when the %s does not exist', async (_case, product) => {
      products.findById.mockResolvedValue(product);

      await expect(service.addItem('cart-1', request, 'en')).rejects.toMatchObject({
        status: 404,
        response: { code: 'PRODUCT_NOT_FOUND' },
      });
    });

    it('starts again when another request changed the cart in between', async () => {
      // Not in the cart when read, but another tab adds it before this request does.
      model.findById
        .mockReturnValueOnce(query({ _id: 'cart-1', items: [] }))
        .mockReturnValueOnce(query(cartWith(1)));
      model.findOneAndUpdate
        .mockReturnValueOnce(query(null))
        .mockReturnValueOnce(query(cartWith(3)));

      const { cart } = await service.addItem('cart-1', request, 'en');

      expect(cart.items[0].quantity).toBe(3);
    });

    it('gives up after a few attempts instead of trying forever', async () => {
      model.findById.mockReturnValue(query(cartWith(1)));
      model.findOneAndUpdate.mockReturnValue(query(null));

      await expect(service.addItem('cart-1', request, 'en')).rejects.toMatchObject({ status: 503 });
      expect(model.findOneAndUpdate).toHaveBeenCalledTimes(3);
    });
  });

  describe('changing an item', () => {
    const cart = {
      _id: 'cart-1',
      items: [{ productId: 'p001', sku: 'p001-s', quantity: 4, priceWhenAdded: 80 }],
    };
    const NOT_IN_CART = { status: 404, response: { code: 'CART_ITEM_NOT_FOUND' } };

    beforeEach(() => {
      model.findById.mockReturnValue(query(cart));
      model.findOneAndUpdate.mockReturnValue(query(cart));
      products.findById.mockResolvedValue({
        price: 100,
        variants: [{ sku: 'p001-s', stock: 5 }],
      });
    });

    it('sets the quantity, and leaves the price when added as it is', async () => {
      const change = await service.updateQuantity('cart-1', 'p001-s', 5, 'en');

      expect(change.cartId).toBe('cart-1');
      expect(model.findOneAndUpdate).toHaveBeenCalledExactlyOnceWith(
        { _id: 'cart-1', 'items.sku': 'p001-s' },
        { $set: { 'items.$.quantity': 5, updatedAt: expect.any(Date) } },
        { returnDocument: 'after' },
      );
    });

    it('refuses a quantity above the stock', async () => {
      await expect(service.updateQuantity('cart-1', 'p001-s', 6, 'en')).rejects.toMatchObject({
        status: 409,
        response: { details: { sku: 'p001-s', availableStock: 5, quantityInCart: 4 } },
      });
      expect(model.findOneAndUpdate).not.toHaveBeenCalled();
    });

    it('cannot change the quantity of a discontinued item', async () => {
      products.findById.mockResolvedValue(null);

      await expect(service.updateQuantity('cart-1', 'p001-s', 1, 'en')).rejects.toMatchObject({
        status: 404,
        response: { code: 'PRODUCT_NOT_FOUND' },
      });
    });

    it('removes an item, even when its product is discontinued', async () => {
      products.findById.mockResolvedValue(null);

      await service.removeItem('cart-1', 'p001-s', 'en');

      expect(model.findOneAndUpdate).toHaveBeenCalledExactlyOnceWith(
        { _id: 'cart-1', 'items.sku': 'p001-s' },
        { $pull: { items: { sku: 'p001-s' } }, $set: { updatedAt: expect.any(Date) } },
        { returnDocument: 'after' },
      );
    });

    it('answers 404 without a cart', async () => {
      await expect(service.updateQuantity(undefined, 'p001-s', 1, 'en')).rejects.toMatchObject(
        NOT_IN_CART,
      );
      await expect(service.removeItem(undefined, 'p001-s', 'en')).rejects.toMatchObject(
        NOT_IN_CART,
      );
    });

    it('answers 404 for an item that is not in the cart, or has just been removed', async () => {
      model.findOneAndUpdate.mockReturnValue(query(null));

      await expect(service.updateQuantity('cart-1', 'other', 1, 'en')).rejects.toMatchObject(
        NOT_IN_CART,
      );
      await expect(service.updateQuantity('cart-1', 'p001-s', 1, 'en')).rejects.toMatchObject(
        NOT_IN_CART,
      );
      await expect(service.removeItem('cart-1', 'p001-s', 'en')).rejects.toMatchObject(NOT_IN_CART);
    });
  });
});
