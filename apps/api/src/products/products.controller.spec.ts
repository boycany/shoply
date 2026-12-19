import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { ProductsController } from './products.controller.js';
import { LeanProduct, ProductsService } from './products.service.js';

const leanProduct: LeanProduct = {
  _id: 'p001',
  name: 'Nova X5 智慧型手機',
  brand: 'Nova',
  promoText: null,
  description: 'A product for tests.',
  images: [],
  categoryId: 'c-smartphone',
  price: 24900,
  originalPrice: null,
  tags: [],
  variants: [{ sku: 'p001-blk-128', options: { color: '曜石黑' }, stock: 12 }],
  rating: 4.6,
  reviewCount: 328,
  soldCount: 1520,
  createdAt: new Date('2026-11-20T10:00:00Z'),
};

describe('ProductsController', () => {
  let controller: ProductsController;
  const service = { findById: vi.fn() };

  beforeEach(async () => {
    vi.resetAllMocks();
    const module = await Test.createTestingModule({
      controllers: [ProductsController],
      providers: [{ provide: ProductsService, useValue: service }],
    }).compile();

    controller = module.get(ProductsController);
  });

  it('returns the product converted to the API shape', async () => {
    service.findById.mockResolvedValue(leanProduct);

    const product = await controller.findOne('p001');

    expect(service.findById).toHaveBeenCalledWith('p001');
    expect(product.id).toBe('p001');
    expect(product).not.toHaveProperty('_id');
    expect(product.createdAt).toBe('2026-11-20T10:00:00.000Z');
  });

  it('throws NotFoundException when the product does not exist', async () => {
    service.findById.mockResolvedValue(null);

    await expect(controller.findOne('p999')).rejects.toBeInstanceOf(NotFoundException);
  });
});
