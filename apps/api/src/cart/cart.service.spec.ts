import { getModelToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';

import { ProductsService } from '../products/products.service.js';
import { CartService } from './cart.service.js';
import { CartEntity } from './schemas/cart.schema.js';

const EMPTY_CART = { items: [], totalQuantity: 0, subtotal: 0 };

describe('CartService', () => {
  let service: CartService;
  const model = { findById: vi.fn() };
  const products = { findByIds: vi.fn() };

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
});
